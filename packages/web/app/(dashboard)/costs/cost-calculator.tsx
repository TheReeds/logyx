'use client'

import { useMemo, useState } from 'react'
import { calculateCost } from '@logyx/shared/domain/costs'
import { PERU_CITIES, CARGO_TYPE_LABELS, findCity } from '@logyx/shared/utils/cities'
import type { CargoType } from '@logyx/shared/types/domain'
import { CostBreakdown } from '@/components/cost-breakdown'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'

export function CostCalculator() {
  const [originCity, setOriginCity] = useState('Lima')
  const [destinationCity, setDestinationCity] = useState('Arequipa')
  const [weightKg, setWeightKg] = useState(1000)
  const [cargoType, setCargoType] = useState<CargoType>('general')

  const breakdown = useMemo(() => {
    const origin = findCity(originCity)
    const destination = findCity(destinationCity)
    if (!origin || !destination || originCity === destinationCity || weightKg <= 0) return null
    return calculateCost(origin.point, destination.point, weightKg, cargoType)
  }, [originCity, destinationCity, weightKg, cargoType])

  return (
    <div className="grid max-w-3xl gap-6 md:grid-cols-2">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="origin">Origen</Label>
          <Select id="origin" value={originCity} onChange={(e) => setOriginCity(e.target.value)}>
            {PERU_CITIES.map((c) => (
              <option key={c.name} value={c.name}>{c.name} ({c.region})</option>
            ))}
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="destination">Destino</Label>
          <Select id="destination" value={destinationCity} onChange={(e) => setDestinationCity(e.target.value)}>
            {PERU_CITIES.map((c) => (
              <option key={c.name} value={c.name}>{c.name} ({c.region})</option>
            ))}
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="weight">Peso (kg)</Label>
          <Input
            id="weight"
            type="number"
            min={1}
            max={30000}
            value={weightKg}
            onChange={(e) => setWeightKg(Number(e.target.value))}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="cargoType">Tipo de carga</Label>
          <Select id="cargoType" value={cargoType} onChange={(e) => setCargoType(e.target.value as CargoType)}>
            {(Object.entries(CARGO_TYPE_LABELS) as [CargoType, string][]).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        {breakdown ? (
          <CostBreakdown data={breakdown} />
        ) : (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
            {originCity === destinationCity
              ? 'Elige un origen y destino distintos'
              : 'Completa los datos para ver la estimación'}
          </div>
        )}
      </div>
    </div>
  )
}
