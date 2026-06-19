-- Feature 1.6 — Incidencias / disputas.
-- Cualquier participante del envío puede reportar una incidencia (daño, retraso,
-- pérdida, pago, otro). El reporte pone el envío en estado 'issue' y abre un hilo
-- de comentarios. Se cierra con una resolución; opcionalmente reencauza el envío.
-- El operador (torre de control) ve y puede resolver todas las incidencias.

CREATE TABLE IF NOT EXISTS public.incidents (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id        UUID NOT NULL REFERENCES public.shipments ON DELETE CASCADE,
  reported_by_org_id UUID NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
  category           TEXT NOT NULL,            -- damage | delay | loss | payment | other
  description        TEXT NOT NULL,
  status             TEXT NOT NULL DEFAULT 'open',  -- open | resolved
  resolution         TEXT,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at        TIMESTAMPTZ
);

CREATE INDEX idx_incidents_shipment ON public.incidents(shipment_id, status);

CREATE TABLE IF NOT EXISTS public.incident_comments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id   UUID NOT NULL REFERENCES public.incidents ON DELETE CASCADE,
  author_org_id UUID NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
  body          TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_incident_comments ON public.incident_comments(incident_id, created_at);

ALTER TABLE public.incidents         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_comments ENABLE ROW LEVEL SECURITY;

-- ─── Helper: ¿el caller puede acceder a la incidencia? ─────────────────────────

CREATE OR REPLACE FUNCTION public.can_access_incident(inc UUID)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_operator() OR EXISTS (
    SELECT 1
    FROM public.incidents i
    JOIN public.shipments s ON s.id = i.shipment_id
    JOIN public.shipment_requests r ON r.id = s.request_id
    WHERE i.id = inc
      AND (s.carrier_org_id = public.auth_org_id() OR r.requester_org_id = public.auth_org_id())
  )
$$;

-- Participantes del envío + operador
CREATE POLICY "incident_read" ON public.incidents
  FOR SELECT USING (public.is_operator() OR public.org_in_shipment(shipment_id));

CREATE POLICY "incident_comment_read" ON public.incident_comments
  FOR SELECT USING (public.can_access_incident(incident_id));

CREATE POLICY "incident_comment_insert" ON public.incident_comments
  FOR INSERT WITH CHECK (
    author_org_id = public.auth_org_id()
    AND public.can_access_incident(incident_id)
  );

-- Inserción/cierre de incidencias solo vía RPC (SECURITY DEFINER); sin policy de INSERT/UPDATE directa

ALTER PUBLICATION supabase_realtime ADD TABLE public.incidents;
ALTER PUBLICATION supabase_realtime ADD TABLE public.incident_comments;

-- ─── Reportar incidencia ────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.report_incident(
  shipment_uuid UUID,
  category_value TEXT,
  description_value TEXT
)
RETURNS public.incidents LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_org   UUID;
  shp          public.shipments%ROWTYPE;
  req          public.shipment_requests%ROWTYPE;
  counterpart  UUID;
  new_incident public.incidents%ROWTYPE;
BEGIN
  caller_org := public.auth_org_id();
  IF caller_org IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;
  IF coalesce(trim(description_value), '') = '' THEN
    RAISE EXCEPTION 'La descripción es obligatoria';
  END IF;

  SELECT * INTO shp FROM public.shipments WHERE id = shipment_uuid FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Envío no encontrado';
  END IF;
  SELECT * INTO req FROM public.shipment_requests WHERE id = shp.request_id;
  IF caller_org <> shp.carrier_org_id AND caller_org <> req.requester_org_id THEN
    RAISE EXCEPTION 'Solo los participantes del envío pueden reportar incidencias';
  END IF;
  IF shp.status = 'cancelled' THEN
    RAISE EXCEPTION 'No se puede reportar sobre un envío cancelado';
  END IF;

  INSERT INTO public.incidents (shipment_id, reported_by_org_id, category, description)
  VALUES (shipment_uuid, caller_org, category_value, description_value)
  RETURNING * INTO new_incident;

  -- El envío pasa a 'issue' (dispara el espejo a la solicitud y la notificación de estado)
  IF shp.status <> 'issue' THEN
    UPDATE public.shipments SET status = 'issue' WHERE id = shp.id;
  END IF;

  -- Notifica a la contraparte
  counterpart := CASE WHEN caller_org = shp.carrier_org_id
                      THEN req.requester_org_id ELSE shp.carrier_org_id END;
  PERFORM public.notify_org(
    counterpart, 'incident', 'Se reportó una incidencia',
    left(description_value, 80),
    '/shipments/' || shp.request_id::text
  );

  RETURN new_incident;
END;
$$;

-- ─── Resolver incidencia ─────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.resolve_incident(
  incident_uuid UUID,
  resolution_value TEXT,
  shipment_next public.shipment_status DEFAULT NULL
)
RETURNS public.incidents LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_org   UUID;
  inc          public.incidents%ROWTYPE;
  shp          public.shipments%ROWTYPE;
  req          public.shipment_requests%ROWTYPE;
BEGIN
  caller_org := public.auth_org_id();
  IF caller_org IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;
  IF NOT public.can_access_incident(incident_uuid) THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;

  SELECT * INTO inc FROM public.incidents WHERE id = incident_uuid FOR UPDATE;
  IF inc.status <> 'open' THEN
    RAISE EXCEPTION 'La incidencia ya está cerrada';
  END IF;

  IF shipment_next IS NOT NULL
     AND shipment_next NOT IN ('picked_up', 'in_transit', 'delivered', 'cancelled') THEN
    RAISE EXCEPTION 'Estado de envío no válido para resolución: %', shipment_next;
  END IF;

  UPDATE public.incidents
    SET status = 'resolved', resolution = resolution_value, resolved_at = now()
    WHERE id = inc.id RETURNING * INTO inc;

  SELECT * INTO shp FROM public.shipments WHERE id = inc.shipment_id FOR UPDATE;
  IF shipment_next IS NOT NULL THEN
    UPDATE public.shipments
      SET status = shipment_next,
          delivered_at = CASE WHEN shipment_next = 'delivered' THEN now() ELSE delivered_at END
      WHERE id = shp.id;
  END IF;

  -- Notifica a ambos participantes (excepto a quien resuelve)
  SELECT * INTO req FROM public.shipment_requests WHERE id = shp.request_id;
  IF req.requester_org_id <> caller_org THEN
    PERFORM public.notify_org(req.requester_org_id, 'incident', 'Incidencia resuelta',
      left(resolution_value, 80), '/shipments/' || shp.request_id::text);
  END IF;
  IF shp.carrier_org_id <> caller_org THEN
    PERFORM public.notify_org(shp.carrier_org_id, 'incident', 'Incidencia resuelta',
      left(resolution_value, 80), '/shipments/' || shp.request_id::text);
  END IF;

  RETURN inc;
END;
$$;

GRANT EXECUTE ON FUNCTION public.report_incident(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_incident(UUID, TEXT, public.shipment_status) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.report_incident(UUID, TEXT, TEXT) FROM anon;
REVOKE EXECUTE ON FUNCTION public.resolve_incident(UUID, TEXT, public.shipment_status) FROM anon;
