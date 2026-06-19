import type { CostBreakdown as CostBreakdownData } from '@logyx/shared/types/domain'
import { formatCurrency, formatDistance } from '@logyx/shared/utils/format'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Truck, Fuel, Receipt, ShieldAlert, Award, FileText } from 'lucide-react'

const ROW_METADATA: Record<string, { label: string; icon: any; color: string }> = {
  baseCost: { label: 'Flete base', icon: Truck, color: 'text-blue-500 bg-blue-50' },
  fuelSurcharge: { label: 'Recargo por combustible (15%)', icon: Fuel, color: 'text-amber-500 bg-amber-50' },
  tollEstimate: { label: 'Peajes estimados', icon: Receipt, color: 'text-indigo-500 bg-indigo-50' },
  handlingFee: { label: 'Manipulación', icon: Award, color: 'text-purple-500 bg-purple-50' },
}

export function CostBreakdown({ data }: { data: CostBreakdownData }) {
  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
      {/* Header Banner */}
      <div className="bg-slate-50/80 border-b border-slate-100 px-5 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText className="h-4.5 w-4.5 text-slate-500" />
          <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">Desglose de Cotización</h3>
        </div>
        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
          {formatDistance(data.distanceKm)}
        </span>
      </div>

      <div className="p-5 space-y-4">
        {/* Receipt Line Items */}
        <div className="space-y-3">
          {(Object.keys(ROW_METADATA) as Array<keyof CostBreakdownData>).map((key) => {
            const meta = ROW_METADATA[key]
            if (!meta) return null
            const Icon = meta.icon
            return (
              <div key={key} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${meta.color}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-xs font-bold text-slate-500 truncate">{meta.label}</span>
                </div>
                <span className="text-xs font-bold text-slate-800">{formatCurrency(data[key] as number)}</span>
              </div>
            )
          })}
        </div>

        {/* Premium Voucher Cutout Line */}
        <div className="relative py-2">
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 border-t-2 border-dashed border-slate-200" />
          <div className="absolute left-[-26px] top-1/2 -translate-y-1/2 h-4 w-4 rounded-full bg-[#F8FAFC] border-r border-slate-200/80" />
          <div className="absolute right-[-26px] top-1/2 -translate-y-1/2 h-4 w-4 rounded-full bg-[#F8FAFC] border-l border-slate-200/80" />
        </div>

        {/* Total Price Section */}
        <div className="flex items-center justify-between bg-emerald-50/50 border border-emerald-100 rounded-xl p-3">
          <span className="text-xs font-black text-slate-800 uppercase tracking-wider">Total Estimado</span>
          <span className="text-lg font-black text-emerald-700 bg-emerald-100/50 px-3 py-1 rounded-lg">
            {formatCurrency(data.totalEstimate)}
          </span>
        </div>

        {/* Note */}
        <div className="flex gap-2 rounded-lg bg-blue-50/30 border border-blue-100/30 p-3">
          <ShieldAlert className="h-4 w-4 shrink-0 text-blue-500 mt-0.5" />
          <p className="text-[10px] text-slate-500 font-medium leading-normal">
            Esta cotización es referencial, calculada por distancia vial real. El precio definitivo se establecerá mediante las ofertas y contraofertas de los transportistas.
          </p>
        </div>
      </div>
    </div>
  )
}
