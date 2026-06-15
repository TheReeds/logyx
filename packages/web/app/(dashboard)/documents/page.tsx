import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { formatDateTime } from '@logyx/shared/utils/format'
import { DOCUMENT_TYPE_LABELS } from '@logyx/shared/utils/status'
import type { DocumentType } from '@logyx/shared/types/domain'
import { getUserOrg } from '@/lib/auth/org'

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
    <div className="p-6">
      <h1 className="mb-1 text-2xl font-bold text-gray-900">Documentos</h1>
      <p className="mb-6 text-sm text-gray-500">
        Guías de remisión, comprobantes y evidencias de tus envíos. Súbelos desde el detalle de cada envío.
      </p>

      {withUrls.length === 0 ? (
        <p className="max-w-3xl rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-400">
          Aún no hay documentos. Entra al detalle de un envío para subir guías, comprobantes o evidencias.
        </p>
      ) : (
        <ul className="max-w-3xl space-y-3">
          {withUrls.map((d) => (
            <li key={d.id} className="rounded-xl border border-gray-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-900">{DOCUMENT_TYPE_LABELS[d.type]}</p>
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
              </div>
              <p className="mt-1 text-xs text-gray-500">
                {d.shipments?.shipment_requests
                  ? `${d.shipments.shipment_requests.origin_address} → ${d.shipments.shipment_requests.destination_address}`
                  : 'Envío'}
                {d.shipments?.tracking_code && (
                  <>
                    {' · '}
                    <Link
                      href={`/shipments/${d.shipments.request_id}`}
                      className="font-mono text-brand-600 hover:underline"
                    >
                      {d.shipments.tracking_code}
                    </Link>
                  </>
                )}
                {' · '}
                {formatDateTime(d.created_at)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
