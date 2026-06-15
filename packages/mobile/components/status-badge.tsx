import { Text, View } from 'react-native'
import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { SHIPMENT_STATUS_LABELS } from '@logyx/shared/utils/status'

const STYLES: Record<ShipmentStatus, { bg: string; text: string }> = {
  open: { bg: 'bg-blue-50', text: 'text-blue-700' },
  matched: { bg: 'bg-violet-50', text: 'text-violet-700' },
  pending: { bg: 'bg-amber-50', text: 'text-amber-700' },
  picked_up: { bg: 'bg-amber-50', text: 'text-amber-700' },
  in_transit: { bg: 'bg-sky-50', text: 'text-sky-700' },
  delivered: { bg: 'bg-green-50', text: 'text-green-700' },
  cancelled: { bg: 'bg-gray-100', text: 'text-gray-500' },
  issue: { bg: 'bg-red-50', text: 'text-red-700' },
}

export function StatusBadge({ status }: { status: ShipmentStatus }) {
  const style = STYLES[status]
  return (
    <View className={`rounded-full px-2 py-0.5 ${style.bg}`}>
      <Text className={`text-xs font-medium ${style.text}`}>{SHIPMENT_STATUS_LABELS[status]}</Text>
    </View>
  )
}
