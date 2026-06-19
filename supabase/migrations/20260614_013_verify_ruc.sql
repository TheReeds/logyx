-- Feature 1.2 — Verificación de RUC.
-- v1: validación del dígito verificador (Módulo 11) — formal, sin dependencias
-- externas, funciona de inmediato. El lookup contra el padrón SUNAT (existencia
-- y estado del contribuyente) se hace en la Edge Function verify-ruc cuando se
-- configure el token del proveedor (apis.net.pe u otro).

ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS verified_at TIMESTAMPTZ;

-- ─── Dígito verificador del RUC (Módulo 11) ────────────────────────────────────

CREATE OR REPLACE FUNCTION public.ruc_checksum_ok(ruc TEXT)
RETURNS BOOLEAN LANGUAGE plpgsql IMMUTABLE
SET search_path = public
AS $$
DECLARE
  weights INT[] := ARRAY[5,4,3,2,7,6,5,4,3,2];
  total   INT := 0;
  i       INT;
  chk     INT;
BEGIN
  IF ruc !~ '^\d{11}$' THEN
    RETURN false;
  END IF;
  FOR i IN 1..10 LOOP
    total := total + weights[i] * (substr(ruc, i, 1))::int;
  END LOOP;
  chk := 11 - (total % 11);
  IF chk = 10 THEN chk := 0; END IF;
  IF chk = 11 THEN chk := 1; END IF;
  RETURN chk = (substr(ruc, 11, 1))::int;
END;
$$;

-- ─── Verificar el RUC de la propia organización ────────────────────────────────
-- Valida el dígito verificador y marca la org como verificada. SECURITY DEFINER
-- porque actualiza organizations (la policy de UPDATE es solo de la propia org,
-- pero centralizamos la lógica aquí para que el flag no se pueda falsear).

CREATE OR REPLACE FUNCTION public.verify_ruc()
RETURNS public.organizations LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_org UUID;
  result     public.organizations%ROWTYPE;
BEGIN
  caller_org := public.auth_org_id();
  IF caller_org IS NULL THEN
    RAISE EXCEPTION 'No autenticado';
  END IF;

  SELECT * INTO result FROM public.organizations WHERE id = caller_org FOR UPDATE;

  IF NOT public.ruc_checksum_ok(result.ruc) THEN
    RAISE EXCEPTION 'El RUC no es válido (dígito verificador incorrecto)';
  END IF;

  UPDATE public.organizations
  SET verified = true, verified_at = now()
  WHERE id = caller_org
  RETURNING * INTO result;

  RETURN result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_ruc() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.verify_ruc() FROM anon;
