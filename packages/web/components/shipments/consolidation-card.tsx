'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatCurrency } from '@logyx/shared/utils/format'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { Layers } from 'lucide-react'

interface Group {
  id: string
  status: string
  member_request_ids: string[]
  accepted_by: string[]
  consolidated_price: number | null
  savings_per_member: Record<string, { share: number; savings: number; individual: number }> | null
}

export function ConsolidationCard({ requestId, selfOrgId }: { requestId: string; selfOrgId: string }) {
  const router = useRouter()
  const [group, setGroup] = useState<Group | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from('consolidation_groups')
      .select('id, status, member_request_ids, accepted_by, consolidated_price, savings_per_member')
      .in('status', ['proposed', 'accepted'])
      .or(`lead_request_id.eq.${requestId},member_request_ids.cs.{${requestId}}`)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    setGroup((data as Group | null) ?? null)
  }, [requestId])

  useEffect(() => {
    load()
  }, [load])

  if (!group) return null

  const mine = group.savings_per_member?.[requestId]
  const accepted = group.accepted_by.includes(selfOrgId)

  async function respond(accept: boolean) {
    setBusy(true)
    const supabase = createClient()
    const { error } = await supabase.rpc('respond_consolidation', { group_id: group!.id, accept })
    setBusy(false)
    if (error) {
      toast.error('No se pudo responder', { description: error.message })
      return
    }
    toast.success(accept ? 'Aceptaste la consolidación' : 'Rechazaste la consolidación')
    await load()
    router.refresh()
  }

  return (
    <Card className="border-primary/40 bg-primary/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Layers className="h-4 w-4 text-primary" />
          Propuesta de consolidación
          {group.status === 'accepted' && <Badge variant="success">Confirmada</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <p className="text-muted-foreground">
          Comparte camión con otras {group.member_request_ids.length - 1} carga(s) en una ruta similar y reduce tu costo.
        </p>

        {mine && (
          <div className="rounded-lg border bg-background p-3">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Tu costo individual</span>
              <span className="line-through">{formatCurrency(mine.individual)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Tu cuota consolidada</span>
              <span className="font-semibold text-foreground">{formatCurrency(mine.share)}</span>
            </div>
            <div className="mt-1 flex items-center justify-between border-t pt-1">
              <span className="font-medium">Ahorro</span>
              <Badge variant="success">−{formatCurrency(mine.savings)}</Badge>
            </div>
          </div>
        )}

        {group.status === 'accepted' ? (
          <p className="text-sm text-emerald-700">
            ✓ Todos los miembros aceptaron. El operador asignará un transportista al grupo.
          </p>
        ) : accepted ? (
          <p className="text-sm text-muted-foreground">✓ Aceptaste. Esperando a los demás miembros…</p>
        ) : (
          <div className="flex gap-2">
            <Button size="sm" disabled={busy} onClick={() => respond(true)}>
              {busy ? 'Procesando…' : 'Aceptar consolidación'}
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => respond(false)}>
              Rechazar
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
