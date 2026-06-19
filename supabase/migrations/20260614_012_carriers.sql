-- Feature 1.1 — Perfil de transportista.
-- Datos operativos de la flota de una organización 'carrier': capacidad, tipos
-- de vehículo y zonas de servicio. Base para ofertas más ricas y, más adelante,
-- para el matching de consolidación (Módulo 2) y optimización de retornos (Módulo 3).

CREATE TABLE IF NOT EXISTS public.carriers (
  organization_id   UUID PRIMARY KEY REFERENCES public.organizations ON DELETE CASCADE,
  fleet_size        INTEGER NOT NULL DEFAULT 1 CHECK (fleet_size >= 0),
  capacity_kg       DECIMAL(10, 2) NOT NULL DEFAULT 0 CHECK (capacity_kg >= 0),
  base_rate_per_km  DECIMAL(10, 2) CHECK (base_rate_per_km IS NULL OR base_rate_per_km >= 0),
  vehicle_types     TEXT[] NOT NULL DEFAULT '{}',
  service_zones     TEXT[] NOT NULL DEFAULT '{}',
  active            BOOLEAN NOT NULL DEFAULT true,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.carriers ENABLE ROW LEVEL SECURITY;

-- Lectura pública: la PYME ve la capacidad/zonas del transportista al evaluar ofertas
CREATE POLICY "carrier_read_public" ON public.carriers
  FOR SELECT USING (true);

-- Solo el dueño (org de tipo carrier) gestiona su propio perfil de flota
CREATE POLICY "carrier_write_own" ON public.carriers
  FOR ALL
  USING (organization_id = public.auth_org_id())
  WITH CHECK (organization_id = public.auth_org_id() AND public.auth_org_type() = 'carrier');

-- Mantener updated_at
CREATE OR REPLACE FUNCTION public.touch_carrier_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_carrier_update
  BEFORE UPDATE ON public.carriers
  FOR EACH ROW EXECUTE FUNCTION public.touch_carrier_updated_at();
