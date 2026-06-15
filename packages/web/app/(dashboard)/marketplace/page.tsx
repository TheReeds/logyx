import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { formatCurrency, formatDateTime, formatRating, formatWeight } from '@logyx/shared/utils/format'
import { CARGO_TYPE_LABELS } from '@logyx/shared/utils/cities'
import { getUserOrg } from '@/lib/auth/org'
import { OFFER_STATUS_LABELS } from '@/lib/status'
import { OfferForm } from './offer-form'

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
      <h1 className="mb-1 text-2xl font-bold text-gray-900">Marketplace</h1>
      <p className="mb-6 text-sm text-gray-500">
        {isCarrier
          ? 'Cargas abiertas esperando transportista. Envía tu oferta antes de que expire.'
          : 'Cargas abiertas publicadas por otras empresas en la red.'}
      </p>

      {openRequests.length === 0 ? (
        <p className="max-w-3xl rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-400">
          No hay solicitudes abiertas por ahora. Vuelve más tarde.
        </p>
      ) : (
        <ul className="max-w-3xl space-y-4">
          {openRequests.map((r) => {
            // Por RLS el embed solo trae las ofertas propias del carrier
            const myOffer = r.shipment_offers.find((o) => o.carrier_org_id === org.id)
            return (
              <li key={r.id} className="rounded-xl border border-gray-200 bg-white p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">
                      {r.origin_address} → {r.destination_address}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {formatWeight(r.weight_kg)} · {CARGO_TYPE_LABELS[r.cargo_type as keyof typeof CARGO_TYPE_LABELS] ?? r.cargo_type} ·
                      recojo {formatDateTime(r.required_date)}
                    </p>
                    <p className="mt-1 text-xs text-gray-400">
                      Publicado por {r.organizations.name}
                      {r.organizations.verified && ' ✓'} · ⭐ {formatRating(r.organizations.rating)}
                    </p>
                  </div>
                  {r.total_cost_estimate != null && (
                    <div className="text-right">
                      <p className="text-xs text-gray-400">Estimado</p>
                      <p className="text-sm font-bold text-gray-900">{formatCurrency(r.total_cost_estimate)}</p>
                    </div>
                  )}
                </div>

                <p className="mt-2 text-sm text-gray-600">{r.cargo_description}</p>

                {isCarrier && (
                  <div className="mt-4 border-t border-gray-100 pt-4">
                    {myOffer ? (
                      <p className="text-sm text-gray-500">
                        Ya ofertaste{' '}
                        <span className="font-semibold text-gray-900">{formatCurrency(myOffer.offered_price)}</span>{' '}
                        — estado: {OFFER_STATUS_LABELS[myOffer.status]}
                      </p>
                    ) : (
                      <OfferForm requestId={r.id} carrierOrgId={org.id} suggestedPrice={r.total_cost_estimate} />
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
