-- Feature 1.5 — Garantía de oferta (24h) + Panel de Operador.
-- El operador es una "torre de control": ve todas las solicitudes/ofertas/envíos
-- y puede asignar manualmente un transportista a una carga que lleva demasiado
-- tiempo sin ofertas (rompe el cold-start y sostiene la garantía de 24h).

-- ─── Helper ────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.is_operator()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.auth_org_type() = 'operator'
$$;

-- ─── Visibilidad del operador (políticas SELECT adicionales, permisivas) ────────
-- organizations y reviews ya tienen lectura pública. Faltan requests/offers/shipments.

CREATE POLICY "op_read_requests" ON public.shipment_requests
  FOR SELECT USING (public.is_operator());
CREATE POLICY "op_read_offers" ON public.shipment_offers
  FOR SELECT USING (public.is_operator());
CREATE POLICY "op_read_shipments" ON public.shipments
  FOR SELECT USING (public.is_operator());

-- ─── Asignación manual del operador ─────────────────────────────────────────────
-- Crea (o reusa) la oferta del transportista, la marca aceptada, rechaza las demás
-- pendientes, marca la solicitud como 'matched' y crea el envío. Reaprovecha los
-- triggers de notificación: el INSERT/UPDATE de la oferta notifica al solicitante
-- y al transportista; el INSERT del envío inicia el tracking.

CREATE OR REPLACE FUNCTION public.operator_assign(
  request_uuid UUID,
  carrier_uuid UUID,
  price NUMERIC,
  hours NUMERIC,
  notes_text TEXT DEFAULT NULL
)
RETURNS public.shipments LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  request      public.shipment_requests%ROWTYPE;
  carrier_type public.organization_type;
  the_offer    public.shipment_offers%ROWTYPE;
  new_shipment public.shipments%ROWTYPE;
BEGIN
  IF NOT public.is_operator() THEN
    RAISE EXCEPTION 'Solo un operador puede asignar transportistas';
  END IF;
  IF price <= 0 OR hours <= 0 THEN
    RAISE EXCEPTION 'Precio y horas deben ser mayores a 0';
  END IF;

  SELECT * INTO request FROM public.shipment_requests WHERE id = request_uuid FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Solicitud no encontrada';
  END IF;
  IF request.status <> 'open' THEN
    RAISE EXCEPTION 'La solicitud ya no está abierta (estado: %)', request.status;
  END IF;

  SELECT type INTO carrier_type FROM public.organizations WHERE id = carrier_uuid;
  IF carrier_type IS DISTINCT FROM 'carrier' THEN
    RAISE EXCEPTION 'La organización destino no es un transportista';
  END IF;

  -- Crea o reusa la oferta del transportista para esta solicitud
  SELECT * INTO the_offer FROM public.shipment_offers
    WHERE request_id = request_uuid AND carrier_org_id = carrier_uuid FOR UPDATE;
  IF FOUND THEN
    UPDATE public.shipment_offers
      SET offered_price = price, estimated_hours = hours, notes = COALESCE(notes_text, notes)
      WHERE id = the_offer.id;
  ELSE
    INSERT INTO public.shipment_offers
      (request_id, carrier_org_id, offered_price, estimated_hours, notes, status)
    VALUES (request_uuid, carrier_uuid, price, hours, notes_text, 'pending')
    RETURNING * INTO the_offer;
  END IF;

  -- Marcar aceptada vía UPDATE para disparar la notificación al transportista
  UPDATE public.shipment_offers SET status = 'accepted' WHERE id = the_offer.id;
  UPDATE public.shipment_offers SET status = 'rejected'
    WHERE request_id = request_uuid AND id <> the_offer.id AND status = 'pending';
  UPDATE public.shipment_requests SET status = 'matched' WHERE id = request_uuid;

  INSERT INTO public.shipments (request_id, offer_id, carrier_org_id, status, tracking_code)
  VALUES (request_uuid, the_offer.id, carrier_uuid, 'pending', public.generate_tracking_code())
  RETURNING * INTO new_shipment;

  RETURN new_shipment;
END;
$$;

GRANT EXECUTE ON FUNCTION public.operator_assign(UUID, UUID, NUMERIC, NUMERIC, TEXT) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.operator_assign(UUID, UUID, NUMERIC, NUMERIC, TEXT) FROM anon;
