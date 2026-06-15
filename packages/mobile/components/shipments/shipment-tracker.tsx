import { useCallback, useEffect, useState } from 'react'
import { Alert, Text, TouchableOpacity, View } from 'react-native'
import { formatDateTime } from '@logyx/shared/utils/format'
import {
  SHIPMENT_FLOW_STEPS,
  SHIPMENT_STATUS_LABELS,
  nextShipmentStatus,
  shipmentFlowIndex,
} from '@logyx/shared/utils/status'
import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { supabase } from '@/lib/supabase/client'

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
  const [status, setStatus] = useState<ShipmentStatus>(initialStatus)
  const [startedAt, setStartedAt] = useState<string | null>(initialStartedAt)
  const [deliveredAt, setDeliveredAt] = useState<string | null>(initialDeliveredAt)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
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
    const { error: rpcError } = await supabase.rpc('advance_shipment', {
      shipment_uuid: shipmentId,
      next_status: next,
    })
    if (rpcError) {
      setError(rpcError.message)
    } else if (next === 'delivered') {
      Alert.alert('Envío entregado', 'El envío se marcó como entregado.')
    }
    await refresh()
    setBusy(false)
  }

  const currentIndex = shipmentFlowIndex(status)
  const next = nextShipmentStatus(status)
  const isIssue = status === 'issue'

  return (
    <View className="rounded-xl border border-gray-200 bg-white p-4">
      <View className="mb-4 flex-row items-center justify-between">
        <Text className="text-sm font-semibold text-gray-900">Seguimiento del envío</Text>
        <Text className="text-sm font-semibold text-brand-600">{trackingCode}</Text>
      </View>

      {error && <Text className="mb-3 text-sm text-red-500">{error}</Text>}

      {isIssue ? (
        <View className="rounded-lg bg-red-50 p-4">
          <Text className="text-sm text-red-700">
            ⚠ El transportista reportó una incidencia en este envío.
          </Text>
        </View>
      ) : (
        SHIPMENT_FLOW_STEPS.map((step, i) => {
          const done = currentIndex >= 0 && i <= currentIndex
          const current = i === currentIndex
          const ts =
            step.status === 'picked_up' ? startedAt : step.status === 'delivered' ? deliveredAt : null
          return (
            <View key={step.status} className="mb-3 flex-row items-start gap-3">
              <View
                className={`mt-0.5 h-5 w-5 items-center justify-center rounded-full ${
                  done ? 'bg-brand-600' : 'bg-gray-200'
                }`}
              >
                <Text className={`text-[10px] font-bold ${done ? 'text-white' : 'text-gray-400'}`}>
                  {done ? '✓' : String(i + 1)}
                </Text>
              </View>
              <View>
                <Text
                  className={`text-sm ${
                    current ? 'font-semibold text-gray-900' : done ? 'text-gray-700' : 'text-gray-400'
                  }`}
                >
                  {SHIPMENT_STATUS_LABELS[step.status]}
                </Text>
                {ts && <Text className="text-xs text-gray-500">{formatDateTime(ts)}</Text>}
              </View>
            </View>
          )
        })
      )}

      {isCarrier && next && (
        <View className="mt-3 gap-2">
          <TouchableOpacity
            className="rounded-xl bg-brand-600 py-2.5"
            disabled={busy}
            onPress={() => advance(next)}
          >
            <Text className="text-center text-sm font-semibold text-white">
              {busy ? 'Procesando…' : SHIPMENT_FLOW_STEPS.find((s) => s.status === next)?.actionLabel}
            </Text>
          </TouchableOpacity>
          {!isIssue && (
            <TouchableOpacity
              className="rounded-xl border border-red-200 bg-white py-2.5"
              disabled={busy}
              onPress={() => advance('issue')}
            >
              <Text className="text-center text-sm font-medium text-red-600">Reportar incidencia</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  )
}
