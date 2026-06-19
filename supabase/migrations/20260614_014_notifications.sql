-- Feature 1.3 — Centro de notificaciones in-app.
-- Tabla + triggers que generan notificaciones en los eventos clave + Realtime.
-- El email (Resend) y push (Expo) se enganchan después sobre esta misma tabla.

CREATE TABLE IF NOT EXISTS public.notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
  type            TEXT NOT NULL,           -- offer | offer_accepted | shipment_status | review
  title           TEXT NOT NULL,
  body            TEXT,
  link            TEXT,                    -- ruta in-app, p.ej. /shipments/{request_id}
  read            BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_org ON public.notifications(organization_id, read, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Cada organización ve y marca como leídas solo sus notificaciones
CREATE POLICY "notif_read_own" ON public.notifications
  FOR SELECT USING (organization_id = public.auth_org_id());
CREATE POLICY "notif_update_own" ON public.notifications
  FOR UPDATE USING (organization_id = public.auth_org_id());

-- Inserción solo vía triggers SECURITY DEFINER (no hay policy de INSERT para usuarios)

ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- ─── Helper ────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.notify_org(
  p_org UUID, p_type TEXT, p_title TEXT, p_body TEXT, p_link TEXT
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.notifications (organization_id, type, title, body, link)
  VALUES (p_org, p_type, p_title, p_body, p_link);
END;
$$;

-- ─── Oferta nueva → notifica al solicitante (PYME) ─────────────────────────────

CREATE OR REPLACE FUNCTION public.notif_on_offer()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  req          public.shipment_requests%ROWTYPE;
  carrier_name TEXT;
BEGIN
  SELECT * INTO req FROM public.shipment_requests WHERE id = NEW.request_id;
  SELECT name INTO carrier_name FROM public.organizations WHERE id = NEW.carrier_org_id;
  PERFORM public.notify_org(
    req.requester_org_id, 'offer', 'Nueva oferta recibida',
    carrier_name || ' ofertó S/ ' || NEW.offered_price::text,
    '/shipments/' || req.id::text
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_offer_notify
  AFTER INSERT ON public.shipment_offers
  FOR EACH ROW EXECUTE FUNCTION public.notif_on_offer();

-- ─── Oferta aceptada → notifica al transportista ───────────────────────────────

CREATE OR REPLACE FUNCTION public.notif_on_offer_accepted()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'accepted' AND OLD.status IS DISTINCT FROM 'accepted' THEN
    PERFORM public.notify_org(
      NEW.carrier_org_id, 'offer_accepted', 'Tu oferta fue aceptada',
      'Se creó el envío. Coordina el recojo.',
      '/shipments/' || NEW.request_id::text
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_offer_accepted_notify
  AFTER UPDATE OF status ON public.shipment_offers
  FOR EACH ROW EXECUTE FUNCTION public.notif_on_offer_accepted();

-- ─── Cambio de estado del envío → notifica al solicitante ──────────────────────

CREATE OR REPLACE FUNCTION public.notif_on_shipment_status()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  req public.shipment_requests%ROWTYPE;
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    SELECT * INTO req FROM public.shipment_requests WHERE id = NEW.request_id;
    PERFORM public.notify_org(
      req.requester_org_id, 'shipment_status', 'Tu envío cambió de estado',
      'Estado: ' || NEW.status,
      '/shipments/' || NEW.request_id::text
    );
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_shipment_status_notify
  AFTER UPDATE OF status ON public.shipments
  FOR EACH ROW EXECUTE FUNCTION public.notif_on_shipment_status();

-- ─── Reseña nueva → notifica al calificado ─────────────────────────────────────

CREATE OR REPLACE FUNCTION public.notif_on_review()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.notify_org(
    NEW.reviewed_org_id, 'review', 'Recibiste una nueva reseña',
    'Calificación: ' || NEW.rating::text || '/5',
    '/reputation'
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_review_notify
  AFTER INSERT ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.notif_on_review();
