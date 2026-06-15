'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { calculateCost } from '@logyx/shared/domain/costs'
import { PERU_CITIES, CARGO_TYPE_LABELS, findCity } from '@logyx/shared/utils/cities'
import { createShipmentRequestSchema } from '@logyx/shared/schemas/shipment'
import type { CargoType } from '@logyx/shared/types/domain'
import { createClient } from '@/lib/supabase/client'
import { CostBreakdown } from '@/components/cost-breakdown'

const inputClass =
  'mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500'

export function NewRequestForm({ orgId }: { orgId: string }) {
  const router = useRouter()
  const [originCity, setOriginCity] = useState('Lima')
  const [originDetail, setOriginDetail] = useState('')
  const [destinationCity, setDestinationCity] = useState('Arequipa')
  const [destinationDetail, setDestinationDetail] = useState('')
  const [weightKg, setWeightKg] = useState(500)
  const [cargoType, setCargoType] = useState<CargoType>('general')
  const [description, setDescription] = useState('')
  const [requiredDate, setRequiredDate] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const breakdown = useMemo(() => {
    const origin = findCity(originCity)
    const destination = findCity(destinationCity)
    if (!origin || !destination || originCity === destinationCity || weightKg <= 0) return null
    return calculateCost(origin.point, destination.point, weightKg, cargoType)
  }, [originCity, destinationCity, weightKg, cargoType])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    const origin = findCity(originCity)
    const destination = findCity(destinationCity)
    if (!origin || !destination) return
    if (originCity === destinationCity) {
      setError('El origen y el destino deben ser distintos')
      return
    }

    const originAddress = originDetail ? `${originDetail}, ${originCity}` : originCity
    const destinationAddress = destinationDetail
      ? `${destinationDetail}, ${destinationCity}`
      : destinationCity

    const parsed = createShipmentRequestSchema.safeParse({
      originAddress,
      origin: origin.point,
      destinationAddress,
      destination: destination.point,
      weightKg,
      cargoType,
      cargoDescription: description,
      requiredDate: requiredDate ? new Date(requiredDate).toISOString() : '',
    })

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Revisa los datos del formulario')
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { data: created, error: insertError } = await supabase
      .from('shipment_requests')
      .insert({
        requester_org_id: orgId,
        origin_address: parsed.data.originAddress,
        origin_lat: parsed.data.origin.lat,
        origin_lng: parsed.data.origin.lng,
        destination_address: parsed.data.destinationAddress,
        destination_lat: parsed.data.destination.lat,
        destination_lng: parsed.data.destination.lng,
        weight_kg: parsed.data.weightKg,
        cargo_type: parsed.data.cargoType,
        cargo_description: parsed.data.cargoDescription,
        required_date: parsed.data.requiredDate,
        status: 'open',
        total_cost_estimate: breakdown?.totalEstimate ?? null,
      })
      .select('id')
      .single()

    if (insertError || !created) {
      setError('No se pudo publicar la solicitud. Intenta de nuevo.')
      setLoading(false)
      return
    }

    router.push(`/shipments/${created.id}`)
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="grid max-w-4xl gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="originCity" className="block text-sm font-medium text-gray-700">
              Ciudad de origen
            </label>
            <select id="originCity" value={originCity} onChange={(e) => setOriginCity(e.target.value)} className={inputClass}>
              {PERU_CITIES.map((c) => (
                <option key={c.name} value={c.name}>{c.name} ({c.region})</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="originDetail" className="block text-sm font-medium text-gray-700">
              Dirección de origen
            </label>
            <input
              id="originDetail"
              type="text"
              placeholder="Av. Industrial 123"
              value={originDetail}
              onChange={(e) => setOriginDetail(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="destinationCity" className="block text-sm font-medium text-gray-700">
              Ciudad de destino
            </label>
            <select id="destinationCity" value={destinationCity} onChange={(e) => setDestinationCity(e.target.value)} className={inputClass}>
              {PERU_CITIES.map((c) => (
                <option key={c.name} value={c.name}>{c.name} ({c.region})</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="destinationDetail" className="block text-sm font-medium text-gray-700">
              Dirección de destino
            </label>
            <input
              id="destinationDetail"
              type="text"
              placeholder="Jr. Comercio 456"
              value={destinationDetail}
              onChange={(e) => setDestinationDetail(e.target.value)}
              className={inputClass}
            />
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
              required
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
          <div className="sm:col-span-2">
            <label htmlFor="requiredDate" className="block text-sm font-medium text-gray-700">
              Fecha y hora requerida de recojo
            </label>
            <input
              id="requiredDate"
              type="datetime-local"
              required
              value={requiredDate}
              onChange={(e) => setRequiredDate(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="description" className="block text-sm font-medium text-gray-700">
              Descripción de la carga
            </label>
            <textarea
              id="description"
              rows={3}
              required
              placeholder="Ej. 20 cajas de textiles embalados en pallets, requiere carga techada"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-brand-600 px-6 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {loading ? 'Publicando…' : 'Publicar solicitud'}
        </button>
      </div>

      <div>
        {breakdown ? (
          <CostBreakdown data={breakdown} />
        ) : (
          <div className="flex h-40 items-center justify-center rounded-xl border border-dashed border-gray-300 p-6 text-center text-sm text-gray-400">
            La estimación aparecerá al completar origen, destino y peso
          </div>
        )}
      </div>
    </form>
  )
}
