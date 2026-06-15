-- Fase 4 — Sistema de Reputación.
-- 1) Corrige el cálculo del rating Bayesiano (el trigger anterior mezclaba el
--    rating ya promediado de la organización con el nuevo score y dividía por un
--    conteo que ya incluía la review recién insertada → el promedio derivaba).
--    Ahora se recalcula desde cero a partir de TODAS las reviews: estable e
--    idempotente.
-- 2) Añade el RPC submit_review, que valida participación en el envío entregado
--    y fija reviewer/reviewed correctamente (la policy de INSERT solo comprueba
--    que el reviewer sea la org del caller, no la participación real).

-- ─── Recalcular rating Bayesiano desde todas las reviews ───────────────────────
-- composite_i = puntualidad·0.40 + rating·0.60   (sin columna 'completion';
-- el rating subjetivo cubre completion+rating, igual que el trigger original)
-- rating_org  = (MIN·PRIOR + Σ composite_i) / (MIN + N)   con MIN=10, PRIOR=3.5

CREATE OR REPLACE FUNCTION public.update_org_rating()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  review_count INTEGER;
  score_sum    DECIMAL;
BEGIN
  SELECT COUNT(*), COALESCE(SUM(punctuality * 0.40 + rating * 0.60), 0)
  INTO review_count, score_sum
  FROM public.reviews
  WHERE reviewed_org_id = NEW.reviewed_org_id;

  UPDATE public.organizations
  SET rating = ROUND(((10 * 3.5 + score_sum) / (10 + review_count))::DECIMAL, 2)
  WHERE id = NEW.reviewed_org_id;

  RETURN NEW;
END;
$$;

-- ─── Enviar calificación ───────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.submit_review(
  shipment_uuid    UUID,
  rating_value     SMALLINT,
  punctuality_value SMALLINT,
  comment_value    TEXT DEFAULT NULL
)
RETURNS public.reviews LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_org   UUID;
  shp          public.shipments%ROWTYPE;
  request      public.shipment_requests%ROWTYPE;
  reviewed_org UUID;
  new_review   public.reviews%ROWTYPE;
BEGIN
  SELECT organization_id INTO caller_org FROM public.profiles WHERE id = auth.uid();
  IF caller_org IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  SELECT * INTO shp FROM public.shipments WHERE id = shipment_uuid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Envío no encontrado';
  END IF;
  IF shp.status <> 'delivered' THEN
    RAISE EXCEPTION 'Solo se puede calificar un envío entregado';
  END IF;

  SELECT * INTO request FROM public.shipment_requests WHERE id = shp.request_id;

  -- El solicitante califica al transportista y viceversa
  IF caller_org = request.requester_org_id THEN
    reviewed_org := shp.carrier_org_id;
  ELSIF caller_org = shp.carrier_org_id THEN
    reviewed_org := request.requester_org_id;
  ELSE
    RAISE EXCEPTION 'No participaste en este envío';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.reviews
    WHERE shipment_id = shp.id AND reviewer_org_id = caller_org
  ) THEN
    RAISE EXCEPTION 'Ya calificaste este envío';
  END IF;

  INSERT INTO public.reviews (shipment_id, reviewer_org_id, reviewed_org_id, rating, punctuality, comment)
  VALUES (shp.id, caller_org, reviewed_org, rating_value, punctuality_value, comment_value)
  RETURNING * INTO new_review;

  RETURN new_review;
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_review(UUID, SMALLINT, SMALLINT, TEXT) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.submit_review(UUID, SMALLINT, SMALLINT, TEXT) FROM anon;
