-- Feature 1.4 — Negociación: chat por envío + contraofertas.
-- Un hilo de conversación se identifica por (request_id, carrier_org_id):
-- la PYME solicitante y un transportista que YA ofertó. Un mensaje puede llevar
-- proposed_price (= contraoferta); aceptar la contraoferta actualiza el precio
-- de la oferta. Notificación + Realtime sobre la misma tabla.

CREATE TABLE IF NOT EXISTS public.messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id      UUID NOT NULL REFERENCES public.shipment_requests ON DELETE CASCADE,
  carrier_org_id  UUID NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
  sender_org_id   UUID NOT NULL REFERENCES public.organizations ON DELETE CASCADE,
  body            TEXT,
  proposed_price  DECIMAL(10, 2) CHECK (proposed_price IS NULL OR proposed_price > 0),
  accepted        BOOLEAN NOT NULL DEFAULT false,
  read            BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (body IS NOT NULL OR proposed_price IS NOT NULL)
);

CREATE INDEX idx_messages_thread ON public.messages(request_id, carrier_org_id, created_at);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Participantes del hilo: el solicitante (PYME) o el transportista del hilo.
-- Reutiliza los helpers SECURITY DEFINER que ya rompen la recursión de RLS.
CREATE POLICY "msg_read_participant" ON public.messages
  FOR SELECT USING (
    carrier_org_id = public.auth_org_id()
    OR public.org_owns_request(request_id, public.auth_org_id())
  );

CREATE POLICY "msg_insert_participant" ON public.messages
  FOR INSERT WITH CHECK (
    sender_org_id = public.auth_org_id()
    AND public.org_has_offer_on_request(request_id, carrier_org_id)
    AND (
      carrier_org_id = public.auth_org_id()
      OR public.org_owns_request(request_id, public.auth_org_id())
    )
  );

-- Solo para marcar leídos (la app no edita body/proposed_price tras enviar).
CREATE POLICY "msg_update_participant" ON public.messages
  FOR UPDATE USING (
    carrier_org_id = public.auth_org_id()
    OR public.org_owns_request(request_id, public.auth_org_id())
  );

ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

-- ─── Aceptar contraoferta ──────────────────────────────────────────────────────
-- La acepta el participante que NO la propuso. Actualiza el precio de la oferta
-- pendiente y deja un mensaje de sistema con el precio acordado.

CREATE OR REPLACE FUNCTION public.accept_counter(message_uuid UUID)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_org UUID;
  msg        public.messages%ROWTYPE;
  offer      public.shipment_offers%ROWTYPE;
  request    public.shipment_requests%ROWTYPE;
BEGIN
  caller_org := public.auth_org_id();
  IF caller_org IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  SELECT * INTO msg FROM public.messages WHERE id = message_uuid FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Mensaje no encontrado';
  END IF;
  IF msg.proposed_price IS NULL THEN
    RAISE EXCEPTION 'El mensaje no es una contraoferta';
  END IF;
  IF msg.accepted THEN
    RAISE EXCEPTION 'La contraoferta ya fue aceptada';
  END IF;
  IF caller_org = msg.sender_org_id THEN
    RAISE EXCEPTION 'No puedes aceptar tu propia contraoferta';
  END IF;
  IF NOT (caller_org = msg.carrier_org_id
          OR public.org_owns_request(msg.request_id, caller_org)) THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;

  SELECT * INTO request FROM public.shipment_requests WHERE id = msg.request_id FOR UPDATE;
  IF request.status <> 'open' THEN
    RAISE EXCEPTION 'La solicitud ya no está abierta (estado: %)', request.status;
  END IF;

  SELECT * INTO offer FROM public.shipment_offers
    WHERE request_id = msg.request_id AND carrier_org_id = msg.carrier_org_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Oferta no encontrada';
  END IF;
  IF offer.status <> 'pending' THEN
    RAISE EXCEPTION 'La oferta ya no está pendiente (estado: %)', offer.status;
  END IF;

  UPDATE public.shipment_offers SET offered_price = msg.proposed_price WHERE id = offer.id;
  UPDATE public.messages SET accepted = true WHERE id = msg.id;

  INSERT INTO public.messages (request_id, carrier_org_id, sender_org_id, body)
  VALUES (msg.request_id, msg.carrier_org_id, caller_org,
          'Precio acordado: S/ ' || msg.proposed_price::text);
END;
$$;

GRANT EXECUTE ON FUNCTION public.accept_counter(UUID) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.accept_counter(UUID) FROM anon;

-- ─── Mensaje nuevo → notifica al destinatario ──────────────────────────────────

CREATE OR REPLACE FUNCTION public.notif_on_message()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  req           public.shipment_requests%ROWTYPE;
  recipient_org UUID;
  sender_name   TEXT;
  preview       TEXT;
BEGIN
  SELECT * INTO req FROM public.shipment_requests WHERE id = NEW.request_id;
  -- El destinatario es el participante que no envió el mensaje.
  IF NEW.sender_org_id = NEW.carrier_org_id THEN
    recipient_org := req.requester_org_id;
  ELSE
    recipient_org := NEW.carrier_org_id;
  END IF;

  SELECT name INTO sender_name FROM public.organizations WHERE id = NEW.sender_org_id;
  IF NEW.proposed_price IS NOT NULL THEN
    preview := sender_name || ' propuso S/ ' || NEW.proposed_price::text;
  ELSE
    preview := sender_name || ': ' || left(coalesce(NEW.body, ''), 80);
  END IF;

  PERFORM public.notify_org(
    recipient_org,
    CASE WHEN NEW.proposed_price IS NOT NULL THEN 'counter_offer' ELSE 'message' END,
    CASE WHEN NEW.proposed_price IS NOT NULL THEN 'Nueva contraoferta' ELSE 'Nuevo mensaje' END,
    preview,
    '/shipments/' || NEW.request_id::text
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_message_notify
  AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.notif_on_message();
