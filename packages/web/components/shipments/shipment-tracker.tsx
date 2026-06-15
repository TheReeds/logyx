'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { formatDateTime } from '@logyx/shared/utils/format'
import {
  SHIPMENT_FLOW_STEPS,
  SHIPMENT_STATUS_LABELS,
  nextShipmentStatus,
  shipmentFlowIndex,
} from '@logyx/shared/utils/status'
import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'

interface ShipmentTrackerProps {
  shipmentId: string
  trackingCode: string
  initialStatus: ShipmentStatus
  initialStartedAt: string | null
  initialDeliveredAt: string | null
  isCarrier: boolean
}

export function ShipmentTracker({
  shipmentId,
  trackingCode,
  initialStatus,
  initialStartedAt,
  initialDeliveredAt,
  isCarrier,
}: ShipmentTrackerProps) {
  const router = useRouter()
  const [status, setStatus] = useState<ShipmentStatus>(initialStatus)
  const [startedAt, setStartedAt] = useState<string | null>(initialStartedAt)
  const [deliveredAt, setDeliveredAt] = useState<string | null>(initialDeliveredAt)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmAction, setConfirmAction] = useState<ShipmentStatus | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const refresh = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from('shipments')
      .select('status, started_at, delivered_at')
      .eq('id', shipmentId)
      .maybeSingle()
    if (data) {
      setStatus(data.status)
      setStartedAt(data.started_at)
      setDeliveredAt(data.delivered_at)
    }
  }, [shipmentId])

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`shipment-${shipmentId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'shipments', filter: `id=eq.${shipmentId}` },
        () => {
          refresh()
          toast.info('Estado actualizado', { description: 'El envío ha cambiado de estado.' })
        },
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [shipmentId, refresh])

  async function advance(next: ShipmentStatus) {
    setBusy(true)
    setError(null)
    const supabase = createClient()
    const { error: rpcError } = await supabase.rpc('advance_shipment', {
      shipment_uuid: shipmentId,
      next_status: next,
    })
    if (rpcError) {
      setError(rpcError.message)
      toast.error('Error', { description: rpcError.message })
      setBusy(false)
      return
    }
    await refresh()
    setBusy(false)
    setDialogOpen(false)
    setConfirmAction(null)
    toast.success('Estado actualizado')
    router.refresh()
  }

  const currentIndex = shipmentFlowIndex(status)
  const next = nextShipmentStatus(status)
  const isIssue = status === 'issue'

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm">Seguimiento del envío</CardTitle>
          <span className="font-mono text-sm font-semibold text-primary">{trackingCode}</span>
        </div>
      </CardHeader>
      <CardContent>
        {error && <p className="mb-3 text-sm text-destructive">{error}</p>}

        {isIssue ? (
          <div className="flex items-center gap-2 rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
            <AlertTriangle className="h-4 w-4" />
            El transportista reportó una incidencia en este envío.
          </div>
        ) : (
          <ol className="space-y-4">
            {SHIPMENT_FLOW_STEPS.map((step, i) => {
              const done = currentIndex >= 0 && i <= currentIndex
              const current = i === currentIndex
              const ts = step.status === 'picked_up' ? startedAt : step.status === 'delivered' ? deliveredAt : null
              return (
                <li key={step.status} className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                      done ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {done ? <CheckCircle2 className="h-3 w-3" /> : i + 1}
                  </span>
                  <div>
                    <p className={`text-sm ${current ? 'font-semibold text-foreground' : done ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {SHIPMENT_STATUS_LABELS[step.status]}
                    </p>
                    {ts && <p className="text-xs text-muted-foreground">{formatDateTime(ts)}</p>}
                  </div>
                </li>
              )
            })}
          </ol>
        )}

        {isCarrier && next && (
          <div className="mt-5 flex flex-wrap gap-2">
            <Dialog open={dialogOpen && confirmAction === next} onOpenChange={(o) => { setDialogOpen(o); if (!o) setConfirmAction(null) }}>
              <DialogTrigger asChild>
                <Button onClick={() => setConfirmAction(next)}>
                  {SHIPMENT_FLOW_STEPS.find((s) => s.status === next)?.actionLabel}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Confirmar acción</DialogTitle>
                  <DialogDescription>
                    ¿Estás seguro de avanzar el envío {trackingCode} a &ldquo;
                    {SHIPMENT_STATUS_LABELS[next]}&rdquo;?
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="outline" onClick={() => { setDialogOpen(false); setConfirmAction(null) }}>Cancelar</Button>
                  <Button onClick={() => advance(next)} disabled={busy}>
                    {busy ? 'Procesando…' : 'Confirmar'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Dialog open={dialogOpen && confirmAction === 'issue'} onOpenChange={(o) => { setDialogOpen(o); if (!o) setConfirmAction(null) }}>
              <DialogTrigger asChild>
                <Button variant="destructive" onClick={() => setConfirmAction('issue')}>
                  Reportar incidencia
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Reportar incidencia</DialogTitle>
                  <DialogDescription>
                    ¿Estás seguro de reportar una incidencia para el envío {trackingCode}?
                    Esta acción notificará a la contraparte.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="outline" onClick={() => { setDialogOpen(false); setConfirmAction(null) }}>Cancelar</Button>
                  <Button variant="destructive" onClick={() => advance('issue')} disabled={busy}>
                    {busy ? 'Procesando…' : 'Sí, reportar'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
