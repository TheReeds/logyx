import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { formatCurrency, formatDateTime, formatRating, formatWeight } from '@logyx/shared/utils/format'
import { CARGO_TYPE_LABELS } from '@logyx/shared/utils/cities'
import { getUserOrg } from '@/lib/auth/org'
import { OFFER_STATUS_LABELS } from '@/lib/status'
import { OfferForm } from './offer-form'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { MapPin, Weight, Clock, Star } from 'lucide-react'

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

  const openRequests = (requests ?? []).filter((r) => r.requester_org_id !== org.id)

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Marketplace</h1>
        <p className="text-sm text-muted-foreground">
          {isCarrier
            ? 'Cargas abiertas esperando transportista. Envía tu oferta antes de que expire.'
            : 'Cargas abiertas publicadas por otras empresas en la red.'}
        </p>
      </div>

      {openRequests.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No hay solicitudes abiertas por ahora. Vuelve más tarde.
          </CardContent>
        </Card>
      ) : (
        <div className="max-w-3xl space-y-4">
          {openRequests.map((r) => {
            const myOffer = r.shipment_offers.find((o) => o.carrier_org_id === org.id)
            return (
              <Card key={r.id}>
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-foreground">
                        <MapPin className="mr-1 inline h-3.5 w-3.5 text-muted-foreground" />
                        {r.origin_address} → {r.destination_address}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1"><Weight className="h-3 w-3" />{formatWeight(r.weight_kg)}</span>
                        <span>{CARGO_TYPE_LABELS[r.cargo_type as keyof typeof CARGO_TYPE_LABELS] ?? r.cargo_type}</span>
                        <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />recojo {formatDateTime(r.required_date)}</span>
                      </div>
                      <p className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Star className="h-3 w-3 text-amber-400" />
                        {r.organizations.name}{r.organizations.verified && <Badge variant="success" className="text-[10px]">Verificado</Badge>} · {formatRating(r.organizations.rating)}
                      </p>
                    </div>
                    {r.total_cost_estimate != null && (
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">Estimado</p>
                        <p className="text-lg font-bold text-foreground">{formatCurrency(r.total_cost_estimate)}</p>
                      </div>
                    )}
                  </div>

                  <p className="mt-3 text-sm text-muted-foreground">{r.cargo_description}</p>

                  {isCarrier && (
                    <div className="mt-4 border-t pt-4">
                      {myOffer ? (
                        <p className="text-sm text-muted-foreground">
                          Ya ofertaste{' '}
                          <span className="font-semibold text-foreground">{formatCurrency(myOffer.offered_price)}</span>{' '}
                          — estado: {OFFER_STATUS_LABELS[myOffer.status]}
                        </p>
                      ) : (
                        <OfferForm requestId={r.id} carrierOrgId={org.id} suggestedPrice={r.total_cost_estimate} />
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
