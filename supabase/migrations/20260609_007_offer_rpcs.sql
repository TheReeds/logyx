-- RPCs transaccionales para el flujo de ofertas del marketplace.
-- RLS impide que la PYME inserte el shipment (policy de carrier) o actualice
-- ofertas ajenas, así que la aceptación corre como SECURITY DEFINER validando
-- ownership explícitamente.

-- ─── Generador de código de tracking ──────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.generate_tracking_code()
RETURNS TEXT LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  chars  CONSTANT TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- sin 0/O/1/I
  code   TEXT;
BEGIN
  LOOP
    code := 'LGX-' || (
      SELECT string_agg(substr(chars, (floor(random() * 32) + 1)::int, 1), '')
      FROM generate_series(1, 5)
    );
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.shipments WHERE tracking_code = code);
  END LOOP;
  RETURN code;
END;
$$;

-- ─── Aceptar oferta ────────────────────────────────────────────────────────────
-- Valida que el caller pertenezca a la org dueña de la solicitud, acepta la
-- oferta, rechaza las demás pendientes, crea el shipment y marca la solicitud
-- como 'matched'. Devuelve el shipment creado.

CREATE OR REPLACE FUNCTION public.accept_offer(offer_uuid UUID)
RETURNS public.shipments LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_org   UUID;
  offer        public.shipment_offers%ROWTYPE;
  request      public.shipment_requests%ROWTYPE;
  new_shipment public.shipments%ROWTYPE;
BEGIN
  SELECT organization_id INTO caller_org FROM public.profiles WHERE id = auth.uid();
  IF caller_org IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  SELECT * INTO offer FROM public.shipment_offers WHERE id = offer_uuid FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Oferta no encontrada';
  END IF;
  IF offer.status <> 'pending' THEN
    RAISE EXCEPTION 'La oferta ya no está disponible (estado: %)', offer.status;
  END IF;
  IF offer.expires_at < now() THEN
    RAISE EXCEPTION 'La oferta expiró';
  END IF;

  SELECT * INTO request FROM public.shipment_requests WHERE id = offer.request_id FOR UPDATE;
  IF request.requester_org_id <> caller_org THEN
    RAISE EXCEPTION 'Solo el solicitante puede aceptar ofertas';
  END IF;
  IF request.status <> 'open' THEN
    RAISE EXCEPTION 'La solicitud ya no está abierta (estado: %)', request.status;
  END IF;

  UPDATE public.shipment_offers SET status = 'accepted' WHERE id = offer.id;
  UPDATE public.shipment_offers SET status = 'rejected'
    WHERE request_id = request.id AND id <> offer.id AND status = 'pending';
  UPDATE public.shipment_requests SET status = 'matched' WHERE id = request.id;

  INSERT INTO public.shipments (request_id, offer_id, carrier_org_id, status, tracking_code)
  VALUES (request.id, offer.id, offer.carrier_org_id, 'pending', public.generate_tracking_code())
  RETURNING * INTO new_shipment;

  RETURN new_shipment;
END;
$$;

-- ─── Rechazar oferta ───────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.reject_offer(offer_uuid UUID)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_org UUID;
  offer      public.shipment_offers%ROWTYPE;
BEGIN
  SELECT organization_id INTO caller_org FROM public.profiles WHERE id = auth.uid();
  IF caller_org IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  SELECT * INTO offer FROM public.shipment_offers WHERE id = offer_uuid FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Oferta no encontrada';
  END IF;
  IF offer.status <> 'pending' THEN
    RAISE EXCEPTION 'La oferta ya no está pendiente (estado: %)', offer.status;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.shipment_requests
    WHERE id = offer.request_id AND requester_org_id = caller_org
  ) THEN
    RAISE EXCEPTION 'Solo el solicitante puede rechazar ofertas';
  END IF;

  UPDATE public.shipment_offers SET status = 'rejected' WHERE id = offer.id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.accept_offer(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.reject_offer(UUID) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.accept_offer(UUID) FROM anon;
REVOKE EXECUTE ON FUNCTION public.reject_offer(UUID) FROM anon;
