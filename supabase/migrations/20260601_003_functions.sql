-- ─── Trigger: crear perfil automáticamente al registrarse ─────────────────────

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  new_org_id UUID;
BEGIN
  -- Crear organización a partir de los metadata del signup
  INSERT INTO organizations (name, type, ruc)
  VALUES (
    COALESCE(NEW.raw_user_meta_data->>'org_name', 'Mi Empresa'),
    COALESCE(NEW.raw_user_meta_data->>'org_type', 'pyme')::organization_type,
    COALESCE(NEW.raw_user_meta_data->>'ruc', '00000000000')
  )
  RETURNING id INTO new_org_id;

  -- Crear perfil vinculado al usuario
  INSERT INTO profiles (id, organization_id, full_name)
  VALUES (
    NEW.id,
    new_org_id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email)
  );

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ─── Función: actualizar rating de organización tras nueva review ─────────────

CREATE OR REPLACE FUNCTION update_org_rating()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  current_rating DECIMAL;
  review_count   INTEGER;
  composite      DECIMAL;
BEGIN
  -- Score compuesto: 40% puntualidad + 35% completion (rating) + 25% calificación
  composite := (NEW.punctuality * 0.40 + NEW.rating * 0.35 + NEW.rating * 0.25);

  SELECT rating, COUNT(*) INTO current_rating, review_count
  FROM reviews
  WHERE reviewed_org_id = NEW.reviewed_org_id;

  -- Score Bayesiano: prior=3.5, mínimo=10 reviews para confiar en el score
  UPDATE organizations
  SET rating = ROUND(
    CAST(
      (10 * 3.5 + review_count * current_rating + composite) /
      (10 + review_count + 1)
    AS DECIMAL), 2
  )
  WHERE id = NEW.reviewed_org_id;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_review_created
  AFTER INSERT ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_org_rating();

-- ─── Función: expirar ofertas vencidas ────────────────────────────────────────

CREATE OR REPLACE FUNCTION expire_old_offers()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER
AS $$
BEGIN
  UPDATE shipment_offers
  SET status = 'expired'
  WHERE status = 'pending' AND expires_at < now();
END;
$$;
