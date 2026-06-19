'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { formatDateTime } from '@logyx/shared/utils/format'
import { DOCUMENT_TYPE_LABELS } from '@logyx/shared/utils/status'
import type { DocumentType } from '@logyx/shared/types/domain'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { ExternalLink, Upload, FileText } from 'lucide-react'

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
      toast.error('Error al subir', { description: upErr.message })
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
    toast.success('Documento subido')
  }

  return (
    <Card className="border border-border shadow-sm bg-card">
      <CardHeader>
        <CardTitle className="text-sm font-bold">Documentos</CardTitle>
      </CardHeader>
      <CardContent>
        {error && <p className="mb-3 text-sm text-destructive">{error}</p>}

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Select value={type} onValueChange={(v) => setType(v as DocumentType)}>
            <SelectTrigger className="w-auto">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {DOC_TYPES.map((t) => (
                <SelectItem key={t} value={t}>{DOCUMENT_TYPE_LABELS[t]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="relative">
            <input
              ref={fileRef}
              type="file"
              accept="image/*,application/pdf"
              disabled={busy}
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) handleUpload(f)
              }}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            <Button variant="outline" size="sm" disabled={busy} className="relative">
              <Upload className="mr-1 h-3.5 w-3.5" />
              {busy ? 'Subiendo…' : 'Subir archivo'}
            </Button>
          </div>
        </div>

        {docs === null ? (
          <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
            Cargando documentos…
          </div>
        ) : docs.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            <FileText className="h-6 w-6" />
            Sin documentos aún. Sube la guía de remisión, comprobante o evidencia de entrega.
          </div>
        ) : (
          <div className="space-y-2">
            {docs.map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-lg border border-border p-3">
                <div>
                  <Badge variant="secondary" className="mb-1">{DOCUMENT_TYPE_LABELS[d.type]}</Badge>
                  <p className="text-xs text-muted-foreground">{formatDateTime(d.created_at)}</p>
                </div>
                {d.signedUrl ? (
                  <a
                    href={d.signedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Ver
                  </a>
                ) : (
                  <span className="text-xs text-muted-foreground">No disponible</span>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
