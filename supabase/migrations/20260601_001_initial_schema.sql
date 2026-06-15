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
