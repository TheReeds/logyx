import type { Metadata } from 'next'
import { CostCalculator } from './cost-calculator'

export const metadata: Metadata = { title: 'Cotizador de costos' }

export default function CostsPage() {
  return (
    <div className="p-8 space-y-6 w-full">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-foreground">Cotizador</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Estima el costo logístico de un envío antes de publicar tu solicitud.
        </p>
      </div>
      <CostCalculator />
    </div>
  )
}
