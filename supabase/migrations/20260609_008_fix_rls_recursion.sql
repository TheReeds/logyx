-- Fix: recursión infinita (42P17) entre policies. request_read_carrier
-- (shipment_requests) consulta shipment_offers, cuya policy
-- offer_read_requester consulta de vuelta shipment_requests. Las subqueries
-- dentro de policies aplican el RLS de la tabla referenciada, formando un
-- ciclo. Se rompe con funciones SECURITY DEFINER (consultan sin RLS).

CREATE OR REPLACE FUNCTION public.org_has_offer_on_request(req UUID, org UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM shipment_offers WHERE request_id = req AND carrier_org_id = org
  )
$$;

CREATE OR REPLACE FUNCTION public.org_owns_request(req UUID, org UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM shipment_requests WHERE id = req AND requester_org_id = org
  )
$$;

DROP POLICY "request_read_carrier" ON shipment_requests;
CREATE POLICY "request_read_carrier" ON shipment_requests
  FOR SELECT USING (
    auth_org_type() = 'carrier'
    AND (
      status = 'open'
      OR public.org_has_offer_on_request(id, auth_org_id())
    )
  );

DROP POLICY "offer_read_requester" ON shipment_offers;
CREATE POLICY "offer_read_requester" ON shipment_offers
  FOR SELECT USING (public.org_owns_request(request_id, auth_org_id()));
