'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { formatDateTime } from '@logyx/shared/utils/format'
import { DOCUMENT_TYPE_LABELS } from '@logyx/shared/utils/status'
import type { DocumentType } from '@logyx/shared/types/domain'
import { createClient } from '@/lib/supabase/client'

const BUCKET = 'shipment-documents'

interface DocRow {
  id: string
  type: DocumentType
  file_url: string
  created_at: string
  signedUrl: string | null
}

const DOC_TYPES: DocumentType[] = ['guide', 'receipt', 'evidence', 'order']

export function DocumentsPanel({ shipmentId }: { shipmentId: string }) {
  const [docs, setDocs] = useState<DocRow[] | null>(null)
  const [type, setType] = useState<DocumentType>('guide')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from('documents')
      .select('id, type, file_url, created_at')
      .eq('shipment_id', shipmentId)
      .order('created_at', { ascending: false })

    const rows = data ?? []
    const withUrls = await Promise.all(
      rows.map(async (d) => {
        const { data: signed } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(d.file_url, 3600)
        return { ...d, signedUrl: signed?.signedUrl ?? null }
      }),
    )
    setDocs(withUrls)
  }, [shipmentId])

  useEffect(() => {
    load()
  }, [load])

  async function handleUpload(file: File) {
    setBusy(true)
    setError(null)
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      setError('Sesión expirada.')
      setBusy(false)
      return
    }

    const safeName = file.name.replace(/[^\w.\-]/g, '_')
    const path = `${shipmentId}/${Date.now()}-${safeName}`

    const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file)
    if (upErr) {
      setError(upErr.message)
      setBusy(false)
      return
    }

    const { error: insErr } = await supabase
      .from('documents')
      .insert({ shipment_id: shipmentId, type, file_url: path, uploaded_by: user.id })
    if (insErr) {
      setError(insErr.message)
      setBusy(false)
      return
    }

    if (fileRef.current) fileRef.current.value = ''
    await load()
    setBusy(false)
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <h2 className="mb-4 text-sm font-semibold text-gray-900">Documentos</h2>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select
          value={type}
          onChange={(e) => setType(e.target.value as DocumentType)}
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
        >
          {DOC_TYPES.map((t) => (
            <option key={t} value={t}>
              {DOCUMENT_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,application/pdf"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) handleUpload(f)
          }}
          className="text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-brand-700"
        />
        {busy && <span className="text-sm text-gray-400">Subiendo…</span>}
      </div>

      {docs === null ? (
        <p className="text-sm text-gray-400">Cargando documentos…</p>
      ) : docs.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-sm text-gray-400">
          Sin documentos aún. Sube la guía de remisión, comprobante o evidencia de entrega.
        </p>
      ) : (
        <ul className="space-y-2">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-3">
              <div>
                <p className="text-sm font-medium text-gray-900">{DOCUMENT_TYPE_LABELS[d.type]}</p>
                <p className="text-xs text-gray-400">{formatDateTime(d.created_at)}</p>
              </div>
              {d.signedUrl ? (
                <a
                  href={d.signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-brand-600 hover:text-brand-700"
                >
                  Ver / descargar
                </a>
              ) : (
                <span className="text-xs text-gray-400">No disponible</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
