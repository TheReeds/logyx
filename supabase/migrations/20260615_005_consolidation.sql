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
