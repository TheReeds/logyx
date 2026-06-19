'use client'

import { useMemo } from 'react'
import { formatCurrency, formatWeight } from '@logyx/shared/utils/format'
import { findReturnLoads, type CarrierLeg, type OpenLoad } from '@logyx/shared/domain/returns'
import { OfferForm } from '../marketplace/offer-form'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { MapPin, CornerDownLeft, Navigation } from 'lucide-react'

export interface ReturnLoadMeta {
  requestId: string
  originLabel: string
  destinationLabel: string
  weightKg: number
  costEstimate: number | null
  requesterName: string
}

export function ReturnsList({
  legs,
  loads,
  meta,
  carrierOrgId,
}: {
  legs: CarrierLeg[]
  loads: OpenLoad[]
  meta: Record<string, ReturnLoadMeta>
  carrierOrgId: string
}) {
  const suggestions = useMemo(() => findReturnLoads(legs, loads), [legs, loads])

  if (suggestions.length === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-muted-foreground">
          No hay cargas de retorno sugeridas por ahora. Aparecerán cuando tengas envíos en curso y existan cargas
          abiertas cerca de tus destinos.
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {suggestions.map((s) => {
        const m = meta[s.requestId]
        if (!m) return null
        return (
          <Card key={s.requestId}>
            <CardContent className="pt-6">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-foreground">
                    <MapPin className="mr-1 inline h-3.5 w-3.5 text-muted-foreground" />
                    {m.originLabel} → {m.destinationLabel}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{m.requesterName}</span>
                    <span>{formatWeight(m.weightKg)}</span>
                    <span className="inline-flex items-center gap-1">
                      <Navigation className="h-3 w-3" />
                      recojo a {s.pickupDistanceKm} km de tu destino
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {s.isBackhaul && (
                      <Badge variant="success" className="text-[10px]">
                        <CornerDownLeft className="mr-1 h-3 w-3" />
                        Retorno a tu base
                      </Badge>
                    )}
                    <Badge variant="neutral" className="text-[10px]">
                      Afinidad {Math.round(s.score * 100)}%
                    </Badge>
                  </div>
                </div>
                {m.costEstimate != null && (
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Estimado</p>
                    <p className="text-lg font-bold text-foreground">{formatCurrency(m.costEstimate)}</p>
                  </div>
                )}
              </div>

              <div className="mt-4 border-t pt-4">
                <OfferForm requestId={s.requestId} carrierOrgId={carrierOrgId} suggestedPrice={m.costEstimate} />
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
