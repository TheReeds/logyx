'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatCurrency, formatWeight } from '@logyx/shared/utils/format'
import { findConsolidationGroups, type ConsolidatableRequest } from '@logyx/shared/domain/consolidation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Layers } from 'lucide-react'

export interface OpenRequestLite extends ConsolidatableRequest {
  originLabel: string
  destinationLabel: string
}

export function ConsolidationOpportunities({
  requests,
  excludeIds,
}: {
  requests: OpenRequestLite[]
  excludeIds: string[]
}) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)

  const groups = useMemo(() => {
    const exclude = new Set(excludeIds)
    return findConsolidationGroups(requests.filter((r) => !exclude.has(r.id)))
  }, [requests, excludeIds])

  const labelById = useMemo(() => {
    const m = new Map<string, OpenRequestLite>()
    requests.forEach((r) => m.set(r.id, r))
    return m
  }, [requests])

  async function propose(groupIndex: number) {
    const g = groups[groupIndex]!
    setBusy(g.leadRequestId)
    const savings: Record<string, { share: number; savings: number; individual: number; weight: number }> = {}
    g.shares.forEach((s) => {
      savings[s.requestId] = {
        share: s.consolidatedShare,
        savings: s.savings,
        individual: s.individualEstimate,
        weight: s.weightKg,
      }
    })
    const supabase = createClient()
    const { error } = await supabase.rpc('propose_consolidation', {
      lead_request: g.leadRequestId,
      members: g.memberRequestIds,
      price: g.consolidatedPrice,
      savings,
      score: g.routeMatchScore,
    })
    setBusy(null)
    if (error) {
      toast.error('No se pudo proponer', { description: error.message })
      return
    }
    toast.success('Consolidación propuesta', { description: 'Se notificó a los miembros del grupo.' })
    router.refresh()
  }

  if (groups.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
        No hay oportunidades de consolidación entre las solicitudes abiertas.
      </p>
    )
  }

  return (
    <div className="space-y-3">
      {groups.map((g, i) => {
        const lead = labelById.get(g.leadRequestId)
        return (
          <div key={g.leadRequestId} className="rounded-lg border border-primary/30 bg-primary/5 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Layers className="h-4 w-4 text-primary" />
                  {lead ? `${lead.originLabel} → ${lead.destinationLabel}` : 'Ruta'}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {g.memberRequestIds.length} cargas · afinidad {Math.round(g.routeMatchScore * 100)}%
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground">Ahorro total</p>
                <p className="text-lg font-bold text-emerald-600">{formatCurrency(g.totalSavings)}</p>
              </div>
            </div>

            <div className="mt-3 space-y-1">
              {g.shares.map((s) => {
                const r = labelById.get(s.requestId)
                return (
                  <div key={s.requestId} className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">
                      {r?.originLabel} → {r?.destinationLabel} · {formatWeight(s.weightKg)}
                    </span>
                    <span>
                      <span className="text-muted-foreground line-through">{formatCurrency(s.individualEstimate)}</span>{' '}
                      <span className="font-semibold text-foreground">{formatCurrency(s.consolidatedShare)}</span>{' '}
                      <Badge variant="success" className="text-[10px]">−{formatCurrency(s.savings)}</Badge>
                    </span>
                  </div>
                )
              })}
            </div>

            <div className="mt-3 flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                Consolidado: <span className="font-semibold text-foreground">{formatCurrency(g.consolidatedPrice)}</span>{' '}
                (vs {formatCurrency(g.totalIndividual)})
              </p>
              <Button size="sm" disabled={busy !== null} onClick={() => propose(i)}>
                {busy === g.leadRequestId ? 'Proponiendo…' : 'Proponer consolidación'}
              </Button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
