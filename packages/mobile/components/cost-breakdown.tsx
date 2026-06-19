import { Text, View } from 'react-native'
import type { CostBreakdown as CostBreakdownData } from '@logyx/shared/types/domain'
import { formatCurrency, formatDistance } from '@logyx/shared/utils/format'

const ROWS: Array<{ key: keyof CostBreakdownData; label: string; icon: string }> = [
  { key: 'baseCost', label: 'Flete base', icon: '🚚' },
  { key: 'fuelSurcharge', label: 'Combustible (15%)', icon: '⛽' },
  { key: 'tollEstimate', label: 'Peajes estimados', icon: '🎫' },
  { key: 'handlingFee', label: 'Manipulación', icon: '📦' },
]

export function CostBreakdown({ data }: { data: CostBreakdownData }) {
  return (
    <View className="relative rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm overflow-visible">
      {/* Visual Header */}
      <View className="mb-4 flex-row items-center justify-between border-b border-slate-100 pb-3">
        <View className="flex-row items-center gap-2">
          <Text className="text-sm font-semibold text-slate-800">Desglose de Costos</Text>
        </View>
        <View className="bg-slate-100 px-2.5 py-0.5 rounded-full">
          <Text className="text-[10px] font-semibold text-slate-500">{formatDistance(data.distanceKm)}</Text>
        </View>
      </View>

      {/* Rows */}
      <View className="space-y-2.5 pb-4">
        {ROWS.map(({ key, label, icon }) => (
          <View key={key} className="flex-row items-center justify-between bg-slate-50/50 p-2.5 rounded-xl border border-slate-100/60">
            <View className="flex-row items-center gap-2.5">
              <View className="h-7 w-7 rounded-lg bg-white border border-slate-200/50 items-center justify-center shadow-sm">
                <Text className="text-xs">{icon}</Text>
              </View>
              <Text className="text-xs font-semibold text-slate-600">{label}</Text>
            </View>
            <Text className="text-xs font-bold text-slate-800">{formatCurrency(data[key])}</Text>
          </View>
        ))}
      </View>

      {/* Perforation Line & Circle Cuts */}
      <View className="flex-row items-center justify-between py-2 overflow-visible">
        {/* Left perforation hole */}
        <View className="absolute left-[-26px] h-5 w-5 rounded-full bg-slate-50 border-r border-slate-200/80 z-10" />
        
        {/* Dashed divider */}
        <View className="w-full border-t border-dashed border-slate-200" />
        
        {/* Right perforation hole */}
        <View className="absolute right-[-26px] h-5 w-5 rounded-full bg-slate-50 border-l border-slate-200/80 z-10" />
      </View>

      {/* Emerald Highlight Total Block */}
      <View className="mt-2 flex-row items-center justify-between bg-emerald-50/70 border border-emerald-100 p-3.5 rounded-xl">
        <Text className="text-xs font-semibold text-emerald-800">Total estimado</Text>
        <Text className="text-base font-bold text-emerald-700">{formatCurrency(data.totalEstimate)}</Text>
      </View>

      <Text className="mt-3 text-[10px] font-medium text-slate-400 text-center leading-relaxed">
        Referencial. El precio final se define en la oferta del transportista.
      </Text>
    </View>
  )
}
