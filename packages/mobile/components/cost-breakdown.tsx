import { Text, View } from 'react-native'
import type { CostBreakdown as CostBreakdownData } from '@logyx/shared/types/domain'
import { formatCurrency, formatDistance } from '@logyx/shared/utils/format'

const ROWS: Array<{ key: keyof CostBreakdownData; label: string }> = [
  { key: 'baseCost', label: 'Flete base' },
  { key: 'fuelSurcharge', label: 'Combustible (15%)' },
  { key: 'tollEstimate', label: 'Peajes estimados' },
  { key: 'handlingFee', label: 'Manipulación' },
]

export function CostBreakdown({ data }: { data: CostBreakdownData }) {
  return (
    <View className="rounded-xl border border-gray-200 bg-white p-4">
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-sm font-semibold text-gray-900">Desglose estimado</Text>
        <Text className="text-xs text-gray-500">{formatDistance(data.distanceKm)}</Text>
      </View>
      {ROWS.map(({ key, label }) => (
        <View key={key} className="mb-2 flex-row items-center justify-between">
          <Text className="text-sm text-gray-500">{label}</Text>
          <Text className="text-sm text-gray-900">{formatCurrency(data[key])}</Text>
        </View>
      ))}
      <View className="mt-1 flex-row items-center justify-between border-t border-gray-200 pt-2">
        <Text className="text-sm font-semibold text-gray-900">Total estimado</Text>
        <Text className="text-sm font-bold text-brand-600">{formatCurrency(data.totalEstimate)}</Text>
      </View>
      <Text className="mt-3 text-xs text-gray-400">
        Referencial. El precio final lo define la oferta del transportista.
      </Text>
    </View>
  )
}
