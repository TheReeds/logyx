-- Fase 3 — Operaciones + Tracking.
-- El transportista hace avanzar el envío por su ciclo de vida. La transición y
-- los timestamps se validan en un RPC SECURITY DEFINER; un trigger espeja el
-- estado del envío sobre la solicitud para que la PYME lo vea en su lista
-- (la PYME no puede tocar shipments, y el carrier no puede tocar la solicitud).

-- ─── Avanzar estado del envío ──────────────────────────────────────────────────
-- Transiciones válidas:
--   pending    → picked_up | issue
--   picked_up  → in_transit | issue
--   in_transit → delivered | issue
-- started_at se fija al recoger; delivered_at al entregar.

CREATE OR REPLACE FUNCTION public.advance_shipment(
  shipment_uuid UUID,
  next_status   public.shipment_status
)
RETURNS public.shipments LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_org   UUID;
  shp          public.shipments%ROWTYPE;
  ok           BOOLEAN;
BEGIN
  SELECT organization_id INTO caller_org FROM public.profiles WHERE id = auth.uid();
  IF caller_org IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  SELECT * INTO shp FROM public.shipments WHERE id = shipment_uuid FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Envío no encontrado';
  END IF;
  IF shp.carrier_org_id <> caller_org THEN
    RAISE EXCEPTION 'Solo el transportista asignado puede actualizar el envío';
  END IF;

  -- Validar la transición
  ok := (shp.status = 'pending'    AND next_status IN ('picked_up', 'issue'))
     OR (shp.status = 'picked_up'  AND next_status IN ('in_transit', 'issue'))
     OR (shp.status = 'in_transit' AND next_status IN ('delivered', 'issue'));
  IF NOT ok THEN
    RAISE EXCEPTION 'Transición no permitida: % → %', shp.status, next_status;
  END IF;

  UPDATE public.shipments
  SET status       = next_status,
      started_at   = CASE WHEN next_status = 'picked_up' AND started_at IS NULL
                          THEN now() ELSE started_at END,
      delivered_at = CASE WHEN next_status = 'delivered'
                          THEN now() ELSE delivered_at END
  WHERE id = shp.id
  RETURNING * INTO shp;

  RETURN shp;
END;
$$;

GRANT EXECUTE ON FUNCTION public.advance_shipment(UUID, public.shipment_status) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.advance_shipment(UUID, public.shipment_status) FROM anon;

-- ─── Espejo del estado sobre la solicitud ──────────────────────────────────────
-- Mantiene shipment_requests.status alineado con el del envío para que la PYME
-- vea el progreso sin permisos de escritura sobre shipments.

CREATE OR REPLACE FUNCTION public.sync_request_status()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IN ('picked_up', 'in_transit', 'delivered', 'issue', 'cancelled') THEN
    UPDATE public.shipment_requests
    SET status = NEW.status
    WHERE id = NEW.request_id;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_shipment_status_change
  AFTER UPDATE OF status ON public.shipments
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.sync_request_status();
