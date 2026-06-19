import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import type { CarrierLeg, OpenLoad } from '@logyx/shared/domain/returns'
import { getUserOrg } from '@/lib/auth/org'
import { ReturnsList, type ReturnLoadMeta } from './returns-list'

export const metadata: Metadata = { title: 'Cargas de retorno' }

interface ShipmentLeg {
  id: string
  shipment_requests: {
    origin_lat: number | null
    origin_lng: number | null
    destination_lat: number | null
    destination_lng: number | null
  } | null
}

interface OpenReq {
  id: string
  requester_org_id: string
  origin_address: string
  destination_address: string
  origin_lat: number | null
  origin_lng: number | null
  destination_lat: number | null
  destination_lng: number | null
  weight_kg: number
  total_cost_estimate: number | null
  organizations: { name: string } | null
  shipment_offers: { carrier_org_id: string }[]
}

export default async function ReturnsPage() {
  const { supabase, user, org } = await getUserOrg()
  if (!user || !org) redirect('/login')
  if (org.type !== 'carrier') redirect('/dashboard')

  const [{ data: legRows }, { data: openRows }] = await Promise.all([
    supabase
      .from('shipments')
      .select('id, shipment_requests(origin_lat, origin_lng, destination_lat, destination_lng)')
      .eq('carrier_org_id', org.id)
      .in('status', ['picked_up', 'in_transit', 'delivered'])
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('shipment_requests')
      .select(
        'id, requester_org_id, origin_address, destination_address, origin_lat, origin_lng, destination_lat, destination_lng, weight_kg, total_cost_estimate, organizations(name), shipment_offers(carrier_org_id)',
      )
      .eq('status', 'open')
      .limit(100),
  ])

  const legs: CarrierLeg[] = ((legRows as ShipmentLeg[] | null) ?? [])
    .filter((s) => s.shipment_requests?.origin_lat != null && s.shipment_requests?.destination_lat != null)
    .map((s) => ({
      shipmentId: s.id,
      origin: { lat: s.shipment_requests!.origin_lat as number, lng: s.shipment_requests!.origin_lng as number },
      destination: {
        lat: s.shipment_requests!.destination_lat as number,
        lng: s.shipment_requests!.destination_lng as number,
      },
    }))

  const open = ((openRows as OpenReq[] | null) ?? []).filter(
    (r) =>
      r.requester_org_id !== org.id &&
      r.origin_lat != null &&
      r.destination_lat != null &&
      !r.shipment_offers.some((o) => o.carrier_org_id === org.id), // aún no ofertó
  )

  const loads: OpenLoad[] = open.map((r) => ({
    requestId: r.id,
    origin: { lat: r.origin_lat as number, lng: r.origin_lng as number },
    destination: { lat: r.destination_lat as number, lng: r.destination_lng as number },
    weightKg: r.weight_kg,
    costEstimate: r.total_cost_estimate,
  }))

  const meta: Record<string, ReturnLoadMeta> = {}
  open.forEach((r) => {
    meta[r.id] = {
      requestId: r.id,
      originLabel: r.origin_address,
      destinationLabel: r.destination_address,
      weightKg: r.weight_kg,
      costEstimate: r.total_cost_estimate,
      requesterName: r.organizations?.name ?? '—',
    }
  })

  return (
    <div className="p-8 space-y-6 w-full">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-foreground">Cargas de retorno</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Cargas abiertas cerca de tus destinos para no volver vacío. Priorizamos las que regresan hacia tu base.
        </p>
      </div>
      <div>
        {legs.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Aún no tienes envíos en curso o recientes. Cuando los tengas, te sugeriremos cargas de retorno.
          </p>
        ) : (
          <ReturnsList legs={legs} loads={loads} meta={meta} carrierOrgId={org.id} />
        )}
      </div>
    </div>
  )
}
