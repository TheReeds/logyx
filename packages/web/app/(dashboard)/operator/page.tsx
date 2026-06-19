import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { formatCurrency, formatWeight } from '@logyx/shared/utils/format'
import { CARGO_TYPE_LABELS } from '@logyx/shared/utils/cities'
import { OFFER_SLA_HOURS, hoursSince, offerSlaBreached } from '@logyx/shared/utils/status'
import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { getUserOrg } from '@/lib/auth/org'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AssignDialog } from './assign-dialog'
import { OperatorIncidents, type OpenIncident } from './operator-incidents'
import { ConsolidationOpportunities, type OpenRequestLite } from './consolidation-opportunities'
import type { CargoType } from '@logyx/shared/types/domain'
import { AlertTriangle, Clock, Inbox, PackageCheck, Truck, ShieldAlert, Layers } from 'lucide-react'

export const metadata: Metadata = { title: 'Operaciones' }

interface RequestRow {
  id: string
  requester_org_id: string
  origin_address: string
  destination_address: string
  origin_lat: number | null
  origin_lng: number | null
  destination_lat: number | null
  destination_lng: number | null
  weight_kg: number
  cargo_type: string
  required_date: string
  total_cost_estimate: number | null
  created_at: string
  status: ShipmentStatus
  organizations: { name: string } | null
  shipment_offers: { id: string }[]
}

interface CarrierOption {
  organization_id: string
  capacity_kg: number
  base_rate_per_km: number | null
  vehicle_types: string[]
  service_zones: string[]
  organizations: { name: string; rating: number; verified: boolean } | null
}

function Metric({ icon: Icon, label, value, tone }: { icon: typeof Inbox; label: string; value: number; tone?: 'danger' }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 pt-6">
        <div className={`rounded-lg p-2 ${tone === 'danger' ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-2xl font-bold text-foreground">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}

export default async function OperatorPage() {
  const { supabase, user, org } = await getUserOrg()
  if (!user || !org) redirect('/login')
  if (org.type !== 'operator') redirect('/dashboard')

  const [{ data: requests }, { data: carriers }, { data: incidentRows }, { data: groupRows }] = await Promise.all([
    supabase
      .from('shipment_requests')
      .select(
        'id, requester_org_id, origin_address, destination_address, origin_lat, origin_lng, destination_lat, destination_lng, weight_kg, cargo_type, required_date, total_cost_estimate, created_at, status, organizations(name), shipment_offers(id)',
      )
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('carriers')
      .select('organization_id, capacity_kg, base_rate_per_km, vehicle_types, service_zones, organizations(name, rating, verified)')
      .eq('active', true),
    supabase
      .from('incidents')
      .select('id, category, description, created_at, shipments(request_id, shipment_requests(origin_address, destination_address))')
      .eq('status', 'open')
      .order('created_at', { ascending: true }),
    supabase
      .from('consolidation_groups')
      .select('member_request_ids, status')
      .in('status', ['proposed', 'accepted']),
  ])

  const activeGroups = (groupRows as { member_request_ids: string[] }[] | null) ?? []
  const groupedRequestIds = activeGroups.flatMap((g) => g.member_request_ids)

  const all = (requests as RequestRow[] | null) ?? []
  const carrierOptions = (carriers as CarrierOption[] | null) ?? []

  const openIncidents: OpenIncident[] = (
    (incidentRows as
      | {
          id: string
          category: string
          description: string
          created_at: string
          shipments: { request_id: string; shipment_requests: { origin_address: string; destination_address: string } | null } | null
        }[]
      | null) ?? []
  ).map((i) => ({
    id: i.id,
    category: i.category,
    description: i.description,
    created_at: i.created_at,
    request_id: i.shipments?.request_id ?? null,
    route: i.shipments?.shipment_requests
      ? `${i.shipments.shipment_requests.origin_address} → ${i.shipments.shipment_requests.destination_address}`
      : '—',
  }))

  const open = all.filter((r) => r.status === 'open')

  // Candidatas a consolidación: solicitudes abiertas con coordenadas
  const consolidatable: OpenRequestLite[] = open
    .filter((r) => r.origin_lat != null && r.destination_lat != null)
    .map((r) => ({
      id: r.id,
      requesterOrgId: r.requester_org_id,
      origin: { lat: r.origin_lat as number, lng: r.origin_lng as number },
      destination: { lat: r.destination_lat as number, lng: r.destination_lng as number },
      weightKg: r.weight_kg,
      cargoType: r.cargo_type as CargoType,
      requiredDate: r.required_date,
      costEstimate: r.total_cost_estimate,
      originLabel: r.origin_address,
      destinationLabel: r.destination_address,
    }))

  const breached = open.filter((r) => offerSlaBreached(r.status, r.created_at, r.shipment_offers.length))
  const inProgress = all.filter((r) => ['matched', 'pending', 'picked_up', 'in_transit'].includes(r.status))
  const delivered = all.filter((r) => r.status === 'delivered')

  // Las solicitudes en riesgo (incumplen SLA) van primero
  const breachedIds = new Set(breached.map((r) => r.id))
  const sortedOpen = [...open].sort((a, b) => {
    const aB = breachedIds.has(a.id) ? 0 : 1
    const bB = breachedIds.has(b.id) ? 0 : 1
    if (aB !== bB) return aB - bB
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  })

  return (
    <div className="p-8 space-y-6 w-full">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-foreground">Operaciones</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Torre de control. Garantía de servicio: toda solicitud debería recibir oferta en ≤{OFFER_SLA_HOURS} h.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Metric icon={Inbox} label="Abiertas" value={open.length} />
        <Metric icon={AlertTriangle} label={`En riesgo (>${OFFER_SLA_HOURS}h sin ofertas)`} value={breached.length} tone="danger" />
        <Metric icon={Truck} label="En curso" value={inProgress.length} />
        <Metric icon={PackageCheck} label="Entregadas" value={delivered.length} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-bold">
            <Layers className="h-4 w-4 text-primary" />
            Oportunidades de consolidación
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ConsolidationOpportunities requests={consolidatable} excludeIds={groupedRequestIds} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm font-bold">
            <ShieldAlert className="h-4 w-4 text-destructive" />
            Incidencias abiertas ({openIncidents.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <OperatorIncidents incidents={openIncidents} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-bold">Solicitudes abiertas ({sortedOpen.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {sortedOpen.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              No hay solicitudes abiertas.
            </p>
          ) : (
            <div className="space-y-3">
              {sortedOpen.map((r) => {
                const breach = breachedIds.has(r.id)
                const hrs = Math.floor(hoursSince(r.created_at))
                return (
                  <div
                    key={r.id}
                    className={`rounded-lg border p-4 ${breach ? 'border-destructive/40 bg-destructive/5' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link href={`/shipments/${r.id}`} className="text-sm font-semibold text-foreground hover:underline">
                          {r.origin_address} → {r.destination_address}
                        </Link>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          <span>{r.organizations?.name ?? '—'}</span>
                          <span>{formatWeight(r.weight_kg)}</span>
                          <span>{CARGO_TYPE_LABELS[r.cargo_type as keyof typeof CARGO_TYPE_LABELS] ?? r.cargo_type}</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            publicada hace {hrs} h
                          </span>
                          {r.total_cost_estimate != null && <span>est. {formatCurrency(r.total_cost_estimate)}</span>}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        {breach ? (
                          <Badge variant="destructive">Sin ofertas · SLA vencido</Badge>
                        ) : (
                          <Badge variant="neutral">{r.shipment_offers.length} oferta(s)</Badge>
                        )}
                        <AssignDialog
                          requestId={r.id}
                          suggestedPrice={r.total_cost_estimate}
                          carriers={carrierOptions}
                        />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
