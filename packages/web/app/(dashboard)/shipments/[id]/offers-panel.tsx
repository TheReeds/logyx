'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatCurrency } from '@logyx/shared/utils/format'
import type { OfferStatus, ShipmentStatus } from '@logyx/shared/types/domain'
import { createClient } from '@/lib/supabase/client'
import { OFFER_STATUS_LABELS } from '@/lib/status'
import { ReputationBadge } from '@/components/reputation/reputation-badge'

interface OfferRow {
  id: string
  offered_price: number
  estimated_hours: number
  notes: string | null
  status: OfferStatus
  expires_at: string
  organizations: { name: string; rating: number; verified: boolean }
}

const OFFER_BADGE_STYLES: Record<OfferStatus, string> = {
  pending: 'bg-amber-50 text-amber-700',
  accepted: 'bg-green-50 text-green-700',
  rejected: 'bg-gray-100 text-gray-500',
  expired: 'bg-gray-100 text-gray-400',
}

export function OffersPanel({
  requestId,
  requestStatus,
  isOwner,
}: {
  requestId: string
  requestStatus: ShipmentStatus
  isOwner: boolean
}) {
  const router = useRouter()
  const [offers, setOffers] = useState<OfferRow[] | null>(null)
  const [actionId, setActionId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadOffers = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from('shipment_offers')
      .select('id, offered_price, estimated_hours, notes, status, expires_at, organizations(name, rating, verified)')
      .eq('request_id', requestId)
      .order('offered_price', { ascending: true })
    setOffers((data as OfferRow[] | null) ?? [])
  }, [requestId])

  useEffect(() => {
    loadOffers()

    // Ofertas nuevas en tiempo real (Supabase Realtime, respeta RLS)
    const supabase = createClient()
    const channel = supabase
      .channel(`offers-${requestId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'shipment_offers', filter: `request_id=eq.${requestId}` },
        () => loadOffers(),
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [requestId, loadOffers])

  async function handleAction(offerId: string, action: 'accept' | 'reject') {
    setActionId(offerId)
    setError(null)
    const supabase = createClient()
    const { error: rpcError } =
      action === 'accept'
        ? await supabase.rpc('accept_offer', { offer_uuid: offerId })
        : await supabase.rpc('reject_offer', { offer_uuid: offerId })

    if (rpcError) {
      setError(rpcError.message)
      setActionId(null)
      return
    }

    await loadOffers()
    setActionId(null)
    router.refresh()
  }

  const canDecide = isOwner && requestStatus === 'open'

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <h2 className="mb-4 text-sm font-semibold text-gray-900">
        Ofertas recibidas {offers ? `(${offers.length})` : ''}
      </h2>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {offers === null ? (
        <p className="text-sm text-gray-400">Cargando ofertas…</p>
      ) : offers.length === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-sm text-gray-400">
          Aún no hay ofertas. Los transportistas verán tu solicitud en el marketplace.
        </p>
      ) : (
        <ul className="space-y-3">
          {offers.map((offer) => (
            <li key={offer.id} className="rounded-lg border border-gray-200 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {offer.organizations.name}
                    {offer.organizations.verified && <span className="ml-1 text-brand-600" title="Verificado">✓</span>}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
                    <ReputationBadge rating={offer.organizations.rating} />
                    <span>· entrega estimada {offer.estimated_hours} h</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-gray-900">{formatCurrency(offer.offered_price)}</p>
                  <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${OFFER_BADGE_STYLES[offer.status]}`}>
                    {OFFER_STATUS_LABELS[offer.status]}
                  </span>
                </div>
              </div>

              {offer.notes && <p className="mt-2 text-sm text-gray-600">{offer.notes}</p>}

              {canDecide && offer.status === 'pending' && (
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleAction(offer.id, 'accept')}
                    disabled={actionId !== null}
                    className="rounded-lg bg-brand-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                  >
                    {actionId === offer.id ? 'Procesando…' : 'Aceptar oferta'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(offer.id, 'reject')}
                    disabled={actionId !== null}
                    className="rounded-lg border border-gray-300 px-4 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Rechazar
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
