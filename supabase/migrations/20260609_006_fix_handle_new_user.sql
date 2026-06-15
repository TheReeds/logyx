-- Fix 1: handle_new_user usaba RUC fijo '00000000000' cuando el signup no traía
-- metadata (caso Google OAuth). Como organizations.ruc es UNIQUE, el segundo
-- signup sin metadata fallaba. Ahora se genera un placeholder único con prefijo
-- '99' (ningún RUC real en Perú empieza con 99); el onboarding pide completarlo.
-- Fix 2: el trigger corre en la sesión de supabase_auth_admin, cuyo search_path
-- no incluye public → los nombres sin calificar fallaban con "Database error
-- saving new user". Se fija search_path y se califica todo con public.
-- También se toma 'name' como fallback de full_name (Google lo envía así).

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_org_id UUID;
BEGIN
  INSERT INTO public.organizations (name, type, ruc)
  VALUES (
    COALESCE(NEW.raw_user_meta_data->>'org_name', 'Mi Empresa'),
    COALESCE(NEW.raw_user_meta_data->>'org_type', 'pyme')::public.organization_type,
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'ruc', ''),
      '99' || lpad((abs(hashtext(NEW.id::text)) % 1000000000)::text, 9, '0')
    )
  )
  RETURNING id INTO new_org_id;

  INSERT INTO public.profiles (id, organization_id, full_name)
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
