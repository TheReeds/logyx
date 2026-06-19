import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getUserOrg } from '@/lib/auth/org'
import { Card, CardContent } from '@/components/ui/card'
import { Building } from 'lucide-react'
import { MarketplaceRealtime } from './marketplace-realtime'

export const metadata: Metadata = { title: 'Marketplace' }

export default async function MarketplacePage() {
  const { supabase, user, org } = await getUserOrg()
  if (!user || !org) redirect('/login')

  const isCarrier = org.type === 'carrier'

  const { data: requests } = await supabase
    .from('shipment_requests')
    .select(
      'id, origin_address, destination_address, weight_kg, cargo_type, cargo_description, required_date, total_cost_estimate, requester_org_id, organizations(name, rating, verified), shipment_offers(id, offered_price, status, carrier_org_id)',
    )
    .eq('status', 'open')
    .order('required_date', { ascending: true })

  const openRequests = (requests ?? [])
    .filter((r) => r.requester_org_id !== org.id)
    .map((r) => ({
      ...r,
      shipment_offers: r.shipment_offers || [],
    }))

  return (
    <div className="p-8 space-y-6 w-full">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-foreground">Marketplace de Carga</h1>
        <p className="text-sm text-muted-foreground mt-1">
          {isCarrier
            ? 'Encuentra cargas disponibles publicadas por PYMEs y clientes corporativos en tiempo real.'
            : 'Cargas abiertas disponibles publicadas por otras empresas en la plataforma.'}
        </p>
      </div>

      {openRequests.length === 0 ? (
        <Card className="border border-border shadow-sm bg-card">
          <CardContent className="py-16 text-center space-y-2">
            <Building className="h-10 w-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-foreground">Sin cargas disponibles</p>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto">
              No hay solicitudes de transporte abiertas en la red en este momento. Vuelve a consultar más tarde.
            </p>
          </CardContent>
        </Card>
      ) : (
        <MarketplaceRealtime initialRequests={openRequests} isCarrier={isCarrier} org={org} />
      )}
    </div>
  )
}
