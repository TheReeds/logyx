import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { formatDateTime } from '@logyx/shared/utils/format'
import { DOCUMENT_TYPE_LABELS } from '@logyx/shared/utils/status'
import type { DocumentType } from '@logyx/shared/types/domain'
import { getUserOrg } from '@/lib/auth/org'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { FileText, ExternalLink } from 'lucide-react'

export const metadata: Metadata = { title: 'Documentos' }

interface DocRow {
  id: string
  type: DocumentType
  file_url: string
  created_at: string
  shipments: {
    tracking_code: string
    request_id: string
    shipment_requests: { origin_address: string; destination_address: string } | null
  } | null
}

export default async function DocumentsPage() {
  const { supabase, user, org } = await getUserOrg()
  if (!user || !org) redirect('/login')

  const { data } = await supabase
    .from('documents')
    .select(
      'id, type, file_url, created_at, shipments(tracking_code, request_id, shipment_requests(origin_address, destination_address))',
    )
    .order('created_at', { ascending: false })

  const docs = (data as DocRow[] | null) ?? []
  const withUrls = await Promise.all(
    docs.map(async (d) => {
      const { data: signed } = await supabase.storage
        .from('shipment-documents')
        .createSignedUrl(d.file_url, 3600)
      return { ...d, signedUrl: signed?.signedUrl ?? null }
    }),
  )

  return (
    <div className="p-8 space-y-6 w-full">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-foreground">Documentos</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Guías de remisión, comprobantes y evidencias de tus envíos. Súbelos desde el detalle de cada envío.
        </p>
      </div>

      {withUrls.length === 0 ? (
        <Card className="border border-border shadow-sm bg-card">
          <CardContent className="flex flex-col items-center gap-3 py-12">
            <FileText className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Aún no hay documentos. Entra al detalle de un envío para subir guías, comprobantes o evidencias.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card className="border border-border shadow-sm bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead>Envío</TableHead>
                <TableHead>Ruta</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {withUrls.map((d) => (
                <TableRow key={d.id}>
                  <TableCell>
                    <Badge variant="secondary">{DOCUMENT_TYPE_LABELS[d.type]}</Badge>
                  </TableCell>
                  <TableCell>
                    {d.shipments?.tracking_code ? (
                      <Link
                        href={`/shipments/${d.shipments.request_id}`}
                        className="font-mono text-sm font-bold text-primary hover:underline"
                      >
                        {d.shipments.tracking_code}
                      </Link>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {d.shipments?.shipment_requests
                      ? `${d.shipments.shipment_requests.origin_address} → ${d.shipments.shipment_requests.destination_address}`
                      : '—'}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{formatDateTime(d.created_at)}</TableCell>
                  <TableCell>
                    {d.signedUrl ? (
                      <a
                        href={d.signedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Ver
                      </a>
                    ) : (
                      <span className="text-xs text-muted-foreground">No disponible</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  )
}
