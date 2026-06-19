-- Feature 2.1 — Consolidación inteligente: orquestación.
-- La tabla consolidation_groups ya existe (20260615_005). Aquí: columnas de
-- aceptación/transportista, lectura del operador y los RPCs de propuesta/respuesta.

ALTER TABLE public.consolidation_groups
  ADD COLUMN IF NOT EXISTS accepted_by    UUID[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS carrier_org_id UUID REFERENCES public.organizations;

-- El operador (torre de control) ve todos los grupos
DROP POLICY IF EXISTS "consolidation_read_op" ON public.consolidation_groups;
CREATE POLICY "consolidation_read_op" ON public.consolidation_groups
  FOR SELECT USING (public.is_operator());

-- ─── Proponer consolidación (operador) ──────────────────────────────────────────
-- member_request_ids incluye TODAS las solicitudes del grupo (líder incluido).

CREATE OR REPLACE FUNCTION public.propose_consolidation(
  lead_request UUID,
  members UUID[],
  price NUMERIC,
  savings JSONB,
  score NUMERIC
)
RETURNS public.consolidation_groups LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  grp public.consolidation_groups%ROWTYPE;
  rec RECORD;
BEGIN
  IF NOT public.is_operator() THEN
    RAISE EXCEPTION 'Solo un operador puede proponer consolidaciones';
  END IF;
  IF array_length(members, 1) IS NULL OR array_length(members, 1) < 2 THEN
    RAISE EXCEPTION 'Una consolidación requiere al menos 2 solicitudes';
  END IF;
  IF EXISTS (
    SELECT 1 FROM unnest(members) AS mid
    LEFT JOIN public.shipment_requests r ON r.id = mid
    WHERE r.id IS NULL OR r.status <> 'open'
  ) THEN
    RAISE EXCEPTION 'Todas las solicitudes deben existir y estar abiertas';
  END IF;

  INSERT INTO public.consolidation_groups
    (lead_request_id, member_request_ids, route_match_score, consolidated_price, savings_per_member)
  VALUES (lead_request, members, score, price, savings)
  RETURNING * INTO grp;

  FOR rec IN
    SELECT DISTINCT r.requester_org_id AS org
    FROM unnest(members) AS mid
    JOIN public.shipment_requests r ON r.id = mid
  LOOP
    PERFORM public.notify_org(
      rec.org, 'consolidation', 'Propuesta de consolidación',
      'Comparte camión y ahorra. Revisa la propuesta.',
      '/shipments/' || lead_request::text
    );
  END LOOP;

  RETURN grp;
END;
$$;

-- ─── Responder consolidación (miembro) ──────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.respond_consolidation(
  group_id UUID,
  accept BOOLEAN
)
RETURNS public.consolidation_groups LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_org  UUID;
  grp         public.consolidation_groups%ROWTYPE;
  member_orgs UUID[];
BEGIN
  caller_org := public.auth_org_id();
  IF caller_org IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  SELECT * INTO grp FROM public.consolidation_groups WHERE id = group_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Grupo no encontrado';
  END IF;
  IF grp.status <> 'proposed' THEN
    RAISE EXCEPTION 'La propuesta ya no está activa (estado: %)', grp.status;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM unnest(grp.member_request_ids) AS mid
    JOIN public.shipment_requests r ON r.id = mid
    WHERE r.requester_org_id = caller_org
  ) THEN
    RAISE EXCEPTION 'Solo un miembro del grupo puede responder';
  END IF;

  IF NOT accept THEN
    UPDATE public.consolidation_groups SET status = 'rejected' WHERE id = grp.id RETURNING * INTO grp;
    RETURN grp;
  END IF;

  -- Acepta: agrega la org del caller (sin duplicar)
  UPDATE public.consolidation_groups
    SET accepted_by = (
      SELECT array_agg(DISTINCT x) FROM unnest(array_append(accepted_by, caller_org)) AS x
    )
    WHERE id = grp.id
    RETURNING * INTO grp;

  SELECT array_agg(DISTINCT r.requester_org_id) INTO member_orgs
  FROM unnest(grp.member_request_ids) AS mid
  JOIN public.shipment_requests r ON r.id = mid;

  -- Si todas las orgs aceptaron, el grupo queda aceptado
  IF grp.accepted_by @> member_orgs THEN
    UPDATE public.consolidation_groups SET status = 'accepted' WHERE id = grp.id RETURNING * INTO grp;
  END IF;

  RETURN grp;
END;
$$;

GRANT EXECUTE ON FUNCTION public.propose_consolidation(UUID, UUID[], NUMERIC, JSONB, NUMERIC) TO authenticated;
GRANT EXECUTE ON FUNCTION public.respond_consolidation(UUID, BOOLEAN) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.propose_consolidation(UUID, UUID[], NUMERIC, JSONB, NUMERIC) FROM anon;
REVOKE EXECUTE ON FUNCTION public.respond_consolidation(UUID, BOOLEAN) FROM anon;
