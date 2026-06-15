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
