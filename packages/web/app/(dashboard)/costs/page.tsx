import type { Metadata } from 'next'
import { CostCalculator } from './cost-calculator'

export const metadata: Metadata = { title: 'Cotizador de costos' }

export default function CostsPage() {
  return (
    <div className="p-6">
      <h1 className="mb-1 text-2xl font-bold text-foreground">Cotizador</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Estima el costo logístico de un envío antes de publicar tu solicitud.
      </p>
      <CostCalculator />
    </div>
  )
}
