'use client'

import { useMemo, useState } from 'react'
import { calculateCost } from '@logyx/shared/domain/costs'
import { PERU_CITIES, CARGO_TYPE_LABELS, findCity } from '@logyx/shared/utils/cities'
import type { CargoType } from '@logyx/shared/types/domain'
import { CostBreakdown } from '@/components/cost-breakdown'

const inputClass =
  'mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500'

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
        <div>
          <label htmlFor="origin" className="block text-sm font-medium text-gray-700">
            Origen
          </label>
          <select id="origin" value={originCity} onChange={(e) => setOriginCity(e.target.value)} className={inputClass}>
            {PERU_CITIES.map((c) => (
              <option key={c.name} value={c.name}>{c.name} ({c.region})</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="destination" className="block text-sm font-medium text-gray-700">
            Destino
          </label>
          <select id="destination" value={destinationCity} onChange={(e) => setDestinationCity(e.target.value)} className={inputClass}>
            {PERU_CITIES.map((c) => (
              <option key={c.name} value={c.name}>{c.name} ({c.region})</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="weight" className="block text-sm font-medium text-gray-700">
            Peso (kg)
          </label>
          <input
            id="weight"
            type="number"
            min={1}
            max={30000}
            value={weightKg}
            onChange={(e) => setWeightKg(Number(e.target.value))}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="cargoType" className="block text-sm font-medium text-gray-700">
            Tipo de carga
          </label>
          <select id="cargoType" value={cargoType} onChange={(e) => setCargoType(e.target.value as CargoType)} className={inputClass}>
            {(Object.entries(CARGO_TYPE_LABELS) as [CargoType, string][]).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        {breakdown ? (
          <CostBreakdown data={breakdown} />
        ) : (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-gray-300 p-6 text-sm text-gray-400">
            {originCity === destinationCity
              ? 'Elige un origen y destino distintos'
              : 'Completa los datos para ver la estimación'}
          </div>
        )}
      </div>
    </div>
  )
}
