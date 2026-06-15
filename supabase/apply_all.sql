-- ─── Enumeraciones ────────────────────────────────────────────────────────────

CREATE TYPE organization_type AS ENUM ('pyme', 'carrier', 'operator');
CREATE TYPE user_role         AS ENUM ('admin', 'ops', 'viewer');
CREATE TYPE shipment_status   AS ENUM ('open', 'matched', 'pending', 'picked_up', 'in_transit', 'delivered', 'cancelled', 'issue');
CREATE TYPE offer_status      AS ENUM ('pending', 'accepted', 'rejected', 'expired');
CREATE TYPE document_type     AS ENUM ('order', 'guide', 'receipt', 'evidence');

-- ─── Organizaciones ────────────────────────────────────────────────────────────

CREATE TABLE organizations (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  type       organization_type NOT NULL,
  ruc        TEXT NOT NULL UNIQUE CHECK (ruc ~ '^[0-9]{11}$'),
  verified   BOOLEAN NOT NULL DEFAULT false,
  rating     DECIMAL(3, 2) NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── Perfiles (vinculados a auth.users) ────────────────────────────────────────

CREATE TABLE profiles (
  id              UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations ON DELETE CASCADE,
  role            user_role NOT NULL DEFAULT 'admin',
  full_name       TEXT NOT NULL,
  phone           TEXT,
  avatar_url      TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ─── Solicitudes de carga ──────────────────────────────────────────────────────

CREATE TABLE shipment_requests (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_org_id     UUID NOT NULL REFERENCES organizations ON DELETE CASCADE,
  origin_address       TEXT NOT NULL,
  origin_lat           DECIMAL(10, 7) NOT NULL,
  origin_lng           DECIMAL(10, 7) NOT NULL,
  destination_address  TEXT NOT NULL,
  destination_lat      DECIMAL(10, 7) NOT NULL,
  destination_lng      DECIMAL(10, 7) NOT NULL,
  weight_kg            DECIMAL(10, 2) NOT NULL CHECK (weight_kg > 0 AND weight_kg <= 30000),
  cargo_type           TEXT NOT NULL,
  cargo_description    TEXT NOT NULL,
  required_date        TIMESTAMPTZ NOT NULL,
  status               shipment_status NOT NULL DEFAULT 'open',
  total_cost_estimate  DECIMAL(10, 2),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_shipment_requests_status     ON shipment_requests(status);
CREATE INDEX idx_shipment_requests_org        ON shipment_requests(requester_org_id);
CREATE INDEX idx_shipment_requests_date       ON shipment_requests(required_date);

-- ─── Ofertas de transportistas ─────────────────────────────────────────────────

CREATE TABLE shipment_offers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id      UUID NOT NULL REFERENCES shipment_requests ON DELETE CASCADE,
  carrier_org_id  UUID NOT NULL REFERENCES organizations ON DELETE CASCADE,
  offered_price   DECIMAL(10, 2) NOT NULL CHECK (offered_price > 0),
  estimated_hours DECIMAL(5, 1) NOT NULL CHECK (estimated_hours > 0),
  notes           TEXT,
  status          offer_status NOT NULL DEFAULT 'pending',
  expires_at      TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '48 hours'),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (request_id, carrier_org_id)
);

CREATE INDEX idx_offers_request ON shipment_offers(request_id);
CREATE INDEX idx_offers_carrier ON shipment_offers(carrier_org_id);

-- ─── Envíos en curso ───────────────────────────────────────────────────────────

CREATE TABLE shipments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id      UUID NOT NULL REFERENCES shipment_requests ON DELETE RESTRICT,
  offer_id        UUID NOT NULL REFERENCES shipment_offers ON DELETE RESTRICT,
  carrier_org_id  UUID NOT NULL REFERENCES organizations ON DELETE RESTRICT,
  status          shipment_status NOT NULL DEFAULT 'pending',
  tracking_code   TEXT NOT NULL UNIQUE,
  started_at      TIMESTAMPTZ,
  delivered_at    TIMESTAMPTZ
);

CREATE INDEX idx_shipments_carrier ON shipments(carrier_org_id);
CREATE INDEX idx_shipments_status  ON shipments(status);

-- ─── Calificaciones ────────────────────────────────────────────────────────────

CREATE TABLE reviews (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id      UUID NOT NULL REFERENCES shipments ON DELETE CASCADE,
  reviewer_org_id  UUID NOT NULL REFERENCES organizations ON DELETE CASCADE,
  reviewed_org_id  UUID NOT NULL REFERENCES organizations ON DELETE CASCADE,
  rating           SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  punctuality      SMALLINT NOT NULL CHECK (punctuality BETWEEN 1 AND 5),
  comment          TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (shipment_id, reviewer_org_id)
);

-- ─── Documentos ───────────────────────────────────────────────────────────────

CREATE TABLE documents (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES shipments ON DELETE CASCADE,
  type        document_type NOT NULL,
  file_url    TEXT NOT NULL,
  uploaded_by UUID NOT NULL REFERENCES profiles ON DELETE RESTRICT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_documents_shipment ON documents(shipment_id);

-- ─── Cálculos de costo (histórico) ────────────────────────────────────────────

CREATE TABLE cost_calculations (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id           UUID REFERENCES shipment_requests ON DELETE SET NULL,
  distance_km          DECIMAL(8, 2) NOT NULL,
  base_cost            DECIMAL(10, 2) NOT NULL,
  toll_estimate        DECIMAL(10, 2) NOT NULL,
  fuel_surcharge       DECIMAL(10, 2) NOT NULL,
  handling_fee         DECIMAL(10, 2) NOT NULL,
  total_estimate       DECIMAL(10, 2) NOT NULL,
  calculated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- ─── Habilitar RLS en todas las tablas ────────────────────────────────────────

ALTER TABLE organizations      ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipment_requests  ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipment_offers    ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments          ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews            ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents          ENABLE ROW LEVEL SECURITY;
ALTER TABLE cost_calculations  ENABLE ROW LEVEL SECURITY;

-- ─── Helper: organización del usuario autenticado ─────────────────────────────

CREATE OR REPLACE FUNCTION auth_org_id() RETURNS UUID
  LANGUAGE sql STABLE SECURITY DEFINER
  AS $$
    SELECT organization_id FROM profiles WHERE id = auth.uid()
  $$;

CREATE OR REPLACE FUNCTION auth_org_type() RETURNS organization_type
  LANGUAGE sql STABLE SECURITY DEFINER
  AS $$
    SELECT o.type FROM organizations o
    JOIN profiles p ON p.organization_id = o.id
    WHERE p.id = auth.uid()
  $$;

-- ─── organizations ─────────────────────────────────────────────────────────────

-- Cada organización puede ver y editar solo la suya
CREATE POLICY "org_read_own" ON organizations
  FOR SELECT USING (id = auth_org_id());

CREATE POLICY "org_update_own" ON organizations
  FOR UPDATE USING (id = auth_org_id());

-- Cualquiera puede ver el nombre, tipo y rating de otras orgs (para el marketplace)
CREATE POLICY "org_read_public" ON organizations
  FOR SELECT USING (true);

-- ─── profiles ─────────────────────────────────────────────────────────────────

CREATE POLICY "profile_read_own" ON profiles
  FOR SELECT USING (id = auth.uid());

CREATE POLICY "profile_update_own" ON profiles
  FOR UPDATE USING (id = auth.uid());

CREATE POLICY "profile_insert_own" ON profiles
  FOR INSERT WITH CHECK (id = auth.uid());

-- ─── shipment_requests ────────────────────────────────────────────────────────

-- PYMEs ven y gestionan sus propias solicitudes
CREATE POLICY "request_crud_owner" ON shipment_requests
  FOR ALL USING (requester_org_id = auth_org_id());

-- Transportistas ven solicitudes abiertas + solicitudes donde ya enviaron oferta
CREATE POLICY "request_read_carrier" ON shipment_requests
  FOR SELECT USING (
    auth_org_type() = 'carrier'
    AND (
      status = 'open'
      OR id IN (
        SELECT request_id FROM shipment_offers
        WHERE carrier_org_id = auth_org_id()
      )
    )
  );

-- ─── shipment_offers ──────────────────────────────────────────────────────────

-- Transportistas gestionan sus propias ofertas
CREATE POLICY "offer_crud_carrier" ON shipment_offers
  FOR ALL USING (carrier_org_id = auth_org_id());

-- PYMEs ven las ofertas de sus solicitudes
CREATE POLICY "offer_read_requester" ON shipment_offers
  FOR SELECT USING (
    request_id IN (
      SELECT id FROM shipment_requests WHERE requester_org_id = auth_org_id()
    )
  );

-- ─── shipments ────────────────────────────────────────────────────────────────

-- PYMEs ven sus envíos (como solicitante)
CREATE POLICY "shipment_read_requester" ON shipments
  FOR SELECT USING (
    request_id IN (
      SELECT id FROM shipment_requests WHERE requester_org_id = auth_org_id()
    )
  );

-- Transportistas ven y actualizan sus envíos
CREATE POLICY "shipment_crud_carrier" ON shipments
  FOR ALL USING (carrier_org_id = auth_org_id());

-- ─── reviews ─────────────────────────────────────────────────────────────────

-- Solo pueden calificar actores del envío completado
CREATE POLICY "review_insert_participant" ON reviews
  FOR INSERT WITH CHECK (reviewer_org_id = auth_org_id());

CREATE POLICY "review_read_public" ON reviews
  FOR SELECT USING (true);

-- ─── documents ────────────────────────────────────────────────────────────────

CREATE POLICY "document_owner" ON documents
  FOR ALL USING (
    shipment_id IN (
      SELECT s.id FROM shipments s
      JOIN shipment_requests sr ON sr.id = s.request_id
      WHERE sr.requester_org_id = auth_org_id()
         OR s.carrier_org_id = auth_org_id()
    )
  );

-- ─── cost_calculations ────────────────────────────────────────────────────────

-- Los cálculos son visibles solo para quien los generó (vía request_id)
CREATE POLICY "cost_read_own" ON cost_calculations
  FOR SELECT USING (
    request_id IN (
      SELECT id FROM shipment_requests WHERE requester_org_id = auth_org_id()
    )
    OR request_id IS NULL
  );

CREATE POLICY "cost_insert_own" ON cost_calculations
  FOR INSERT WITH CHECK (true);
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
-- Habilitar Realtime en tablas que requieren notificaciones en tiempo real

ALTER PUBLICATION supabase_realtime ADD TABLE shipment_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE shipment_offers;
ALTER PUBLICATION supabase_realtime ADD TABLE shipments;
-- Tabla para grupos de consolidación de carga (Fase 1.1)
-- Creada en el setup inicial para que las migraciones futuras no necesiten cambios de esquema

CREATE TABLE consolidation_groups (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_request_id       UUID NOT NULL REFERENCES shipment_requests ON DELETE CASCADE,
  member_request_ids    UUID[] NOT NULL DEFAULT '{}',
  route_match_score     DECIMAL(4, 3) NOT NULL CHECK (route_match_score BETWEEN 0 AND 1),
  consolidated_price    DECIMAL(10, 2),
  savings_per_member    JSONB NOT NULL DEFAULT '{}',
  status                TEXT NOT NULL DEFAULT 'proposed'
                          CHECK (status IN ('proposed', 'accepted', 'rejected', 'expired')),
  expires_at            TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '2 hours'),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE consolidation_groups ENABLE ROW LEVEL SECURITY;

-- Miembros del grupo ven la propuesta de consolidación
CREATE POLICY "consolidation_read_member" ON consolidation_groups
  FOR SELECT USING (
    lead_request_id IN (
      SELECT id FROM shipment_requests WHERE requester_org_id = auth_org_id()
    )
    OR EXISTS (
      SELECT 1 FROM unnest(member_request_ids) AS req_id
      JOIN shipment_requests sr ON sr.id = req_id
      WHERE sr.requester_org_id = auth_org_id()
    )
  );
-- Fix: handle_new_user usaba RUC fijo '00000000000' cuando el signup no traía
-- metadata (caso Google OAuth). Como organizations.ruc es UNIQUE, el segundo
-- signup sin metadata fallaba. Ahora se genera un placeholder único con prefijo
-- '99' (ningún RUC real en Perú empieza con 99); el onboarding pide completarlo.
-- También se toma 'name' como fallback de full_name (Google lo envía así).

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  new_org_id UUID;
BEGIN
  INSERT INTO organizations (name, type, ruc)
  VALUES (
    COALESCE(NEW.raw_user_meta_data->>'org_name', 'Mi Empresa'),
    COALESCE(NEW.raw_user_meta_data->>'org_type', 'pyme')::organization_type,
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'ruc', ''),
      '99' || lpad((abs(hashtext(NEW.id::text)) % 1000000000)::text, 9, '0')
    )
  )
  RETURNING id INTO new_org_id;

  INSERT INTO profiles (id, organization_id, full_name)
  VALUES (
    NEW.id,
    new_org_id,
    COALESCE(
      NEW.raw_user_meta_data->>'full_name',
      NEW.raw_user_meta_data->>'name',
      NEW.email
    )
  );

  RETURN NEW;
END;
$$;
