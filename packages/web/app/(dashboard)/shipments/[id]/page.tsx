import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { formatCurrency, formatDateTime, formatWeight } from '@logyx/shared/utils/format'
import { CARGO_TYPE_LABELS } from '@logyx/shared/utils/cities'
import { getUserOrg } from '@/lib/auth/org'
import { StatusBadge } from '@/lib/status'
import { ShipmentTracker } from '@/components/shipments/shipment-tracker'
import { ReviewForm } from '@/components/shipments/review-form'
import { DocumentsPanel } from '@/components/shipments/documents-panel'
import { OffersPanel } from './offers-panel'

export const metadata: Metadata = { title: 'Detalle de solicitud' }

export default async function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase, user, org } = await getUserOrg()
  if (!user || !org) redirect('/login')

  const { data: request } = await supabase
    .from('shipment_requests')
    .select('*')
    .eq('id', id)
    .single()

  if (!request) notFound()

  const isOwner = request.requester_org_id === org.id

  const { data: shipment } = await supabase
    .from('shipments')
    .select('id, tracking_code, status, carrier_org_id, started_at, delivered_at')
    .eq('request_id', request.id)
    .maybeSingle()

  const isCarrier = shipment?.carrier_org_id === org.id
  const isParticipant = isOwner || isCarrier

  // Calificación post-entrega: el participante califica a la contraparte.
  let reviewTarget: { id: string; name: string } | null = null
  let alreadyReviewed = false
  if (shipment && shipment.status === 'delivered' && isParticipant) {
    const reviewedOrgId = isOwner ? shipment.carrier_org_id : request.requester_org_id
    const [{ data: reviewedOrg }, { data: existing }] = await Promise.all([
      supabase.from('organizations').select('name').eq('id', reviewedOrgId).single(),
      supabase
        .from('reviews')
        .select('id')
        .eq('shipment_id', shipment.id)
        .eq('reviewer_org_id', org.id)
        .maybeSingle(),
    ])
    reviewTarget = { id: reviewedOrgId, name: reviewedOrg?.name ?? 'la contraparte' }
    alreadyReviewed = existing != null
  }

  return (
    <div className="p-6">
      <Link href="/shipments" className="text-sm text-gray-500 hover:text-gray-900">
        ← Volver a mis solicitudes
      </Link>

      <div className="mt-4 max-w-3xl space-y-6">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-lg font-bold text-gray-900">
                {request.origin_address} → {request.destination_address}
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                {formatWeight(request.weight_kg)} · {CARGO_TYPE_LABELS[request.cargo_type as keyof typeof CARGO_TYPE_LABELS] ?? request.cargo_type} ·
                recojo {formatDateTime(request.required_date)}
              </p>
            </div>
            <StatusBadge status={request.status} />
          </div>
          <p className="mt-3 text-sm text-gray-700">{request.cargo_description}</p>
          <div className="mt-3 flex items-center gap-4 text-sm">
            {request.total_cost_estimate != null && (
              <span className="text-gray-500">
                Costo estimado: <span className="font-semibold text-gray-900">{formatCurrency(request.total_cost_estimate)}</span>
              </span>
            )}
            {shipment && (
              <span className="text-gray-500">
                Tracking: <span className="font-mono font-semibold text-brand-600">{shipment.tracking_code}</span>
              </span>
            )}
          </div>
        </div>

        {shipment && (
          <ShipmentTracker
            shipmentId={shipment.id}
            trackingCode={shipment.tracking_code}
            initialStatus={shipment.status}
            initialStartedAt={shipment.started_at}
            initialDeliveredAt={shipment.delivered_at}
            isCarrier={isCarrier}
          />
        )}

        {shipment && isParticipant && <DocumentsPanel shipmentId={shipment.id} />}

        {reviewTarget &&
          (alreadyReviewed ? (
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">✓ Ya calificaste este envío.</p>
            </div>
          ) : (
            <ReviewForm
              shipmentId={shipment!.id}
              reviewedOrgId={reviewTarget.id}
              reviewedOrgName={reviewTarget.name}
            />
          ))}

        <OffersPanel
          requestId={request.id}
          requestStatus={request.status}
          isOwner={isOwner}
        />
      </div>
    </div>
  )
}
