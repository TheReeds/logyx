'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatCurrency } from '@logyx/shared/utils/format'
import type { OfferStatus, ShipmentStatus } from '@logyx/shared/types/domain'
import { createClient } from '@/lib/supabase/client'
import { OFFER_STATUS_LABELS } from '@/lib/status'
import { ReputationBadge } from '@/components/reputation/reputation-badge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from 'sonner'

interface OfferRow {
  id: string
  offered_price: number
  estimated_hours: number
  notes: string | null
  status: OfferStatus
  expires_at: string
  organizations: { name: string; rating: number; verified: boolean }
}

const OFFER_VARIANTS: Record<OfferStatus, 'warning' | 'success' | 'neutral' | 'destructive'> = {
  pending: 'warning',
  accepted: 'success',
  rejected: 'neutral',
  expired: 'neutral',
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
  const [dialogOpen, setDialogOpen] = useState(false)
  const [selectedOffer, setSelectedOffer] = useState<OfferRow | null>(null)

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

    const supabase = createClient()
    const channel = supabase
      .channel(`offers-${requestId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'shipment_offers', filter: `request_id=eq.${requestId}` },
        () => {
          loadOffers()
          toast.success('Nueva oferta recibida', { description: 'Un transportista ha enviado una oferta.' })
        },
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
      toast.error('Error', { description: rpcError.message })
      setActionId(null)
      return
    }

    await loadOffers()
    setActionId(null)
    setDialogOpen(false)
    setSelectedOffer(null)
    toast.success(action === 'accept' ? 'Oferta aceptada' : 'Oferta rechazada')
    router.refresh()
  }

  const canDecide = isOwner && requestStatus === 'open'

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">
          Ofertas recibidas {offers ? `(${offers.length})` : ''}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {error && <p className="mb-3 text-sm text-destructive">{error}</p>}

        {offers === null ? (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : offers.length === 0 ? (
          <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            Aún no hay ofertas. Los transportistas verán tu solicitud en el marketplace.
          </p>
        ) : (
          <div className="space-y-3">
            {offers.map((offer) => (
              <div key={offer.id} className="rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {offer.organizations.name}
                      {offer.organizations.verified && <Badge variant="success" className="ml-1 text-[10px]">Verificado</Badge>}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                      <ReputationBadge rating={offer.organizations.rating} />
                      <span>· entrega estimada {offer.estimated_hours} h</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-foreground">{formatCurrency(offer.offered_price)}</p>
                    <Badge variant={OFFER_VARIANTS[offer.status]}>
                      {OFFER_STATUS_LABELS[offer.status]}
                    </Badge>
                  </div>
                </div>

                {offer.notes && <p className="mt-2 text-sm text-muted-foreground">{offer.notes}</p>}

                {canDecide && offer.status === 'pending' && (
                  <div className="mt-3 flex gap-2">
                    <Dialog open={dialogOpen && selectedOffer?.id === offer.id} onOpenChange={(o) => { setDialogOpen(o); if (!o) setSelectedOffer(null) }}>
                      <DialogTrigger asChild>
                        <Button
                          size="sm"
                          onClick={() => { setSelectedOffer(offer); setDialogOpen(true) }}
                        >
                          Aceptar oferta
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Confirmar oferta</DialogTitle>
                          <DialogDescription>
                            ¿Aceptar la oferta de <strong>{offer.organizations.name}</strong> por{' '}
                            <strong>{formatCurrency(offer.offered_price)}</strong> (est. {offer.estimated_hours}h)?
                            Las demás ofertas serán rechazadas automáticamente.
                          </DialogDescription>
                        </DialogHeader>
                        <DialogFooter>
                          <Button variant="outline" onClick={() => { setDialogOpen(false); setSelectedOffer(null) }}>
                            Cancelar
                          </Button>
                          <Button
                            onClick={() => handleAction(offer.id, 'accept')}
                            disabled={actionId !== null}
                          >
                            {actionId === offer.id ? 'Procesando…' : 'Sí, aceptar oferta'}
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleAction(offer.id, 'reject')}
                      disabled={actionId !== null}
                    >
                      {actionId === offer.id ? 'Procesando…' : 'Rechazar'}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
