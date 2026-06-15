import type { CostBreakdown as CostBreakdownData } from '@logyx/shared/types/domain'
import { formatCurrency, formatDistance } from '@logyx/shared/utils/format'

const ROWS: Array<{ key: keyof CostBreakdownData; label: string }> = [
  { key: 'baseCost', label: 'Flete base' },
  { key: 'fuelSurcharge', label: 'Recargo por combustible (15%)' },
  { key: 'tollEstimate', label: 'Peajes estimados' },
  { key: 'handlingFee', label: 'Manipulación' },
]

export function CostBreakdown({ data }: { data: CostBreakdownData }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">Desglose estimado</h3>
        <span className="text-xs text-gray-500">{formatDistance(data.distanceKm)}</span>
      </div>
      <dl className="space-y-2">
        {ROWS.map(({ key, label }) => (
          <div key={key} className="flex items-center justify-between text-sm">
            <dt className="text-gray-500">{label}</dt>
            <dd className="text-gray-900">{formatCurrency(data[key])}</dd>
          </div>
        ))}
        <div className="flex items-center justify-between border-t border-gray-200 pt-2 text-sm font-semibold">
          <dt className="text-gray-900">Total estimado</dt>
          <dd className="text-brand-600">{formatCurrency(data.totalEstimate)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-gray-400">
        Referencial, calculado por distancia en línea recta. El precio final lo define la oferta del transportista.
      </p>
    </div>
  )
}
