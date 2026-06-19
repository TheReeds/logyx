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
import { IncidentPanel } from '@/components/shipments/incident-panel'
import { RouteMap } from '@/components/route-map'
import { ConsolidationCard } from '@/components/shipments/consolidation-card'
import { OffersPanel } from './offers-panel'
import { ArrowLeft, Weight, Clock, DollarSign, Hash, MapPin, Flag, Layers } from 'lucide-react'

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
    <div className="p-8 space-y-6 w-full">
      <Link href="/shipments" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="h-4 w-4" />
        Volver a mis solicitudes
      </Link>

      <div className="space-y-6">
        <Card className="border border-border shadow-sm bg-card overflow-hidden">
          <div className="h-1 bg-primary w-full" />
          <CardContent className="p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black tracking-wider uppercase text-muted-foreground bg-slate-100 px-2 py-0.5 rounded">
                    Solicitud de carga
                  </span>
                  {shipment && (
                    <Badge variant="neutral" className="font-mono text-[10px] font-bold py-0.5 px-2 bg-blue-50 text-blue-700 border border-blue-100">
                      Tracking: {shipment.tracking_code}
                    </Badge>
                  )}
                </div>
                <h1 className="text-xl font-black text-foreground mt-1 tracking-tight">
                  Detalles del Envío
                </h1>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant={statusVariant(request.status)} className="px-3 py-1 font-bold text-xs capitalize">
                  {request.status}
                </Badge>
              </div>
            </div>

            {/* Route Map Flow Design */}
            <div className="relative flex flex-col md:flex-row items-start md:items-center gap-6 p-4 rounded-xl border border-slate-100 bg-slate-50/50">
              {/* Origin */}
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                  <MapPin className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Punto de Recojo</p>
                  <p className="text-sm font-bold text-foreground mt-0.5 leading-snug truncate">{request.origin_address}</p>
                </div>
              </div>

              {/* Dotted Line Connector for Desktop */}
              <div className="hidden md:flex flex-col items-center justify-center w-12 shrink-0">
                <div className="h-0.5 w-full border-t border-dashed border-slate-300" />
              </div>

              {/* Destination */}
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <Flag className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">Destino de Entrega</p>
                  <p className="text-sm font-bold text-foreground mt-0.5 leading-snug truncate">{request.destination_address}</p>
                </div>
              </div>
            </div>

            {/* Grid metrics */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-100 bg-card">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-600">
                  <Weight className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Peso total</p>
                  <p className="text-sm font-bold text-foreground mt-0.5">{formatWeight(request.weight_kg)}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-100 bg-card">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-600">
                  <Clock className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Fecha límite</p>
                  <p className="text-xs font-bold text-foreground mt-0.5">{formatDateTime(request.required_date)}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-100 bg-card">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-600">
                  <Layers className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Tipo de carga</p>
                  <p className="text-xs font-bold text-foreground mt-0.5 capitalize">
                    {CARGO_TYPE_LABELS[request.cargo_type as keyof typeof CARGO_TYPE_LABELS] ?? request.cargo_type}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3.5 rounded-xl border border-slate-100 bg-card">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                  <DollarSign className="h-4.5 w-4.5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-muted-foreground uppercase">Presupuesto</p>
                  <p className="text-sm font-black text-emerald-700 mt-0.5">
                    {request.total_cost_estimate != null ? formatCurrency(request.total_cost_estimate) : '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* Description / Instructions */}
            {request.cargo_description && (
              <div className="space-y-1.5 p-4 rounded-xl border border-slate-100 bg-slate-50/30">
                <p className="text-[10px] font-black text-slate-600 uppercase tracking-wider">Instrucciones y descripción</p>
                <p className="text-sm text-foreground/90 leading-relaxed font-medium">{request.cargo_description}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {request.origin_lat != null && request.destination_lat != null && (
          <RouteMap
            origin={{ lat: request.origin_lat, lng: request.origin_lng }}
            destination={{ lat: request.destination_lat, lng: request.destination_lng }}
          />
        )}

        {isOwner && <ConsolidationCard requestId={request.id} selfOrgId={org.id} />}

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

        {shipment && isParticipant && (
          <IncidentPanel shipmentId={shipment.id} selfOrgId={org.id} canReport={isParticipant} />
        )}

        {reviewTarget &&
          (alreadyReviewed ? (
            <Card className="border border-border shadow-sm bg-card">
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
          selfOrgId={org.id}
        />
      </div>
    </div>
  )
}
