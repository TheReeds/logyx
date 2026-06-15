import type { CostBreakdown as CostBreakdownData } from '@logyx/shared/types/domain'
import { formatCurrency, formatDistance } from '@logyx/shared/utils/format'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

const ROWS: Array<{ key: keyof CostBreakdownData; label: string }> = [
  { key: 'baseCost', label: 'Flete base' },
  { key: 'fuelSurcharge', label: 'Recargo por combustible (15%)' },
  { key: 'tollEstimate', label: 'Peajes estimados' },
  { key: 'handlingFee', label: 'Manipulación' },
]

export function CostBreakdown({ data }: { data: CostBreakdownData }) {
  return (
    <Card>
      <CardContent className="pt-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">Desglose estimado</h3>
          <span className="text-xs text-muted-foreground">{formatDistance(data.distanceKm)}</span>
        </div>
        <dl className="space-y-2">
          {ROWS.map(({ key, label }) => (
            <div key={key} className="flex items-center justify-between text-sm">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-foreground">{formatCurrency(data[key])}</dd>
            </div>
          ))}
        </dl>
        <Separator className="my-2" />
        <div className="flex items-center justify-between text-sm font-semibold">
          <dt className="text-foreground">Total estimado</dt>
          <dd className="text-primary">{formatCurrency(data.totalEstimate)}</dd>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Referencial, calculado por distancia en línea recta. El precio final lo define la oferta del transportista.
        </p>
      </CardContent>
    </Card>
  )
}
