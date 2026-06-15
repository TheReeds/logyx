'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatDateTime } from '@logyx/shared/utils/format'
import {
  SHIPMENT_FLOW_STEPS,
  SHIPMENT_STATUS_LABELS,
  nextShipmentStatus,
  shipmentFlowIndex,
} from '@logyx/shared/utils/status'
import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { createClient } from '@/lib/supabase/client'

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
    // El otro lado (PYME ve avanzar al carrier, o viceversa) se entera en vivo.
    const supabase = createClient()
    const channel = supabase
      .channel(`shipment-${shipmentId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'shipments', filter: `id=eq.${shipmentId}` },
        () => refresh(),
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
      setBusy(false)
      return
    }
    await refresh()
    setBusy(false)
    router.refresh()
  }

  const currentIndex = shipmentFlowIndex(status)
  const next = nextShipmentStatus(status)
  const isIssue = status === 'issue'

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-900">Seguimiento del envío</h2>
        <span className="font-mono text-sm font-semibold text-brand-600">{trackingCode}</span>
      </div>

      {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

      {isIssue ? (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
          ⚠ El transportista reportó una incidencia en este envío.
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
                    done ? 'bg-brand-600 text-white' : 'bg-gray-200 text-gray-400'
                  }`}
                >
                  {done ? '✓' : i + 1}
                </span>
                <div>
                  <p className={`text-sm ${current ? 'font-semibold text-gray-900' : done ? 'text-gray-700' : 'text-gray-400'}`}>
                    {SHIPMENT_STATUS_LABELS[step.status]}
                  </p>
                  {ts && <p className="text-xs text-gray-500">{formatDateTime(ts)}</p>}
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {isCarrier && next && (
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => advance(next)}
            disabled={busy}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {busy ? 'Procesando…' : SHIPMENT_FLOW_STEPS.find((s) => s.status === next)?.actionLabel}
          </button>
          {!isIssue && (
            <button
              type="button"
              onClick={() => advance('issue')}
              disabled={busy}
              className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              Reportar incidencia
            </button>
          )}
        </div>
      )}
    </div>
  )
}
