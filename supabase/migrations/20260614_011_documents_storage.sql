-- Fase 5 — Gestión Documental.
-- Bucket privado para documentos de envíos + políticas de Storage por
-- participación en el envío. La tabla `documents` y su RLS (document_owner)
-- ya existen desde el esquema inicial; aquí se añade el almacenamiento físico.
--
-- Convención de ruta: shipment-documents/{shipment_id}/{archivo}
-- → (storage.foldername(name))[1] = shipment_id

-- ─── Helper: ¿la org del caller participa en el envío? ─────────────────────────

CREATE OR REPLACE FUNCTION public.org_in_shipment(shp UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.shipments s
    JOIN public.shipment_requests r ON r.id = s.request_id
    WHERE s.id = shp
      AND (s.carrier_org_id = public.auth_org_id() OR r.requester_org_id = public.auth_org_id())
  );
$$;

-- ─── Bucket privado ────────────────────────────────────────────────────────────

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('shipment-documents', 'shipment-documents', false, 10485760)  -- 10 MB
ON CONFLICT (id) DO NOTHING;

-- ─── Políticas de Storage (participantes del envío) ────────────────────────────

DROP POLICY IF EXISTS "shipment_docs_select" ON storage.objects;
CREATE POLICY "shipment_docs_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'shipment-documents'
    AND public.org_in_shipment(((storage.foldername(name))[1])::uuid)
  );

DROP POLICY IF EXISTS "shipment_docs_insert" ON storage.objects;
CREATE POLICY "shipment_docs_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'shipment-documents'
    AND public.org_in_shipment(((storage.foldername(name))[1])::uuid)
  );

DROP POLICY IF EXISTS "shipment_docs_delete" ON storage.objects;
CREATE POLICY "shipment_docs_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'shipment-documents'
    AND public.org_in_shipment(((storage.foldername(name))[1])::uuid)
  );
