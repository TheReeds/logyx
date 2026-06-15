import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { formatCurrency, formatDateTime, formatWeight } from '@logyx/shared/utils/format'
import { CARGO_TYPE_LABELS } from '@logyx/shared/utils/cities'
import { getUserOrg } from '@/lib/auth/org'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { ShipmentTracker } from '@/components/shipments/shipment-tracker'
import { ReviewForm } from '@/components/shipments/review-form'
import { DocumentsPanel } from '@/components/shipments/documents-panel'
import { OffersPanel } from './offers-panel'
import { ArrowLeft, MapPin, Weight, Clock, DollarSign, Hash } from 'lucide-react'

export const metadata: Metadata = { title: 'Detalle de solicitud' }

const statusVariant = (status: string) => {
  if (status === 'open') return 'info' as const
  if (status === 'delivered') return 'success' as const
  if (status === 'cancelled' || status === 'issue') return 'destructive' as const
  return 'warning' as const
}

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
      <Link href="/shipments" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" />
        Volver a mis solicitudes
      </Link>

      <div className="mt-4 max-w-3xl space-y-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-lg font-bold text-foreground">
                  {request.origin_address} → {request.destination_address}
                </h1>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Weight className="h-3.5 w-3.5" />{formatWeight(request.weight_kg)}</span>
                  <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />recojo {formatDateTime(request.required_date)}</span>
                  <span>{CARGO_TYPE_LABELS[request.cargo_type as keyof typeof CARGO_TYPE_LABELS] ?? request.cargo_type}</span>
                </div>
              </div>
              <Badge variant={statusVariant(request.status)}>{request.status}</Badge>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">{request.cargo_description}</p>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-sm">
              {request.total_cost_estimate != null && (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <DollarSign className="h-3.5 w-3.5" />
                  Costo estimado: <span className="font-semibold text-foreground">{formatCurrency(request.total_cost_estimate)}</span>
                </span>
              )}
              {shipment && (
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <Hash className="h-3.5 w-3.5" />
                  Tracking: <span className="font-mono font-semibold text-primary">{shipment.tracking_code}</span>
                </span>
              )}
            </div>
          </CardContent>
        </Card>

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
            <Card>
              <CardContent className="pt-6">
                <p className="text-sm text-muted-foreground">✓ Ya calificaste este envío.</p>
              </CardContent>
            </Card>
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
