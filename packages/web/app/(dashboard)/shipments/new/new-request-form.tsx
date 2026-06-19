'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { calculateCost } from '@logyx/shared/domain/costs'
import { PERU_CITIES, CARGO_TYPE_LABELS, findCity } from '@logyx/shared/utils/cities'
import { createShipmentRequestSchema } from '@logyx/shared/schemas/shipment'
import type { CargoType } from '@logyx/shared/types/domain'
import { createClient } from '@/lib/supabase/client'
import { CostBreakdown } from '@/components/cost-breakdown'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { DatePicker } from '@/components/ui/date-picker'

export function NewRequestForm({ orgId }: { orgId: string }) {
  const router = useRouter()
  const [originCity, setOriginCity] = useState('Lima')
  const [originDetail, setOriginDetail] = useState('')
  const [destinationCity, setDestinationCity] = useState('Arequipa')
  const [destinationDetail, setDestinationDetail] = useState('')
  const [weightKg, setWeightKg] = useState(500)
  const [cargoType, setCargoType] = useState<CargoType>('general')
  const [description, setDescription] = useState('')
  const [requiredDate, setRequiredDate] = useState<Date | undefined>()
  const [requiredTime, setRequiredTime] = useState('08:00')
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

    const combinedDate = requiredDate
      ? (() => {
          const d = new Date(requiredDate)
          const [hStr, mStr] = requiredTime.split(':')
          d.setHours(Number(hStr) || 0, Number(mStr) || 0, 0, 0)
          return d.toISOString()
        })()
      : ''

    const parsed = createShipmentRequestSchema.safeParse({
      originAddress,
      origin: origin.point,
      destinationAddress,
      destination: destination.point,
      weightKg,
      cargoType,
      cargoDescription: description,
      requiredDate: combinedDate,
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

    toast.success('Solicitud publicada', { description: 'Tu carga ya está en el marketplace.' })
    router.push(`/shipments/${created.id}`)
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="grid max-w-7xl gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="originCity">Ciudad de origen</Label>
            <Select value={originCity} onValueChange={setOriginCity}>
              <SelectTrigger id="originCity">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PERU_CITIES.map((c) => (
                  <SelectItem key={c.name} value={c.name}>{c.name} ({c.region})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="originDetail">Dirección de origen</Label>
            <Input
              id="originDetail"
              type="text"
              placeholder="Av. Industrial 123"
              value={originDetail}
              onChange={(e) => setOriginDetail(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="destinationCity">Ciudad de destino</Label>
            <Select value={destinationCity} onValueChange={setDestinationCity}>
              <SelectTrigger id="destinationCity">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PERU_CITIES.map((c) => (
                  <SelectItem key={c.name} value={c.name}>{c.name} ({c.region})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="destinationDetail">Dirección de destino</Label>
            <Input
              id="destinationDetail"
              type="text"
              placeholder="Jr. Comercio 456"
              value={destinationDetail}
              onChange={(e) => setDestinationDetail(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="weight">Peso (kg)</Label>
            <Input
              id="weight"
              type="number"
              min={1}
              max={30000}
              required
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cargoType">Tipo de carga</Label>
            <Select value={cargoType} onValueChange={(v) => setCargoType(v as CargoType)}>
              <SelectTrigger id="cargoType">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.entries(CARGO_TYPE_LABELS) as [CargoType, string][]).map(([value, label]) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label>Fecha y hora requerida de recojo</Label>
            <div className="flex gap-2">
              <div className="flex-1">
                <DatePicker
                  value={requiredDate}
                  onChange={setRequiredDate}
                  placeholder="Seleccionar fecha"
                />
              </div>
              <Input
                type="time"
                value={requiredTime}
                onChange={(e) => setRequiredTime(e.target.value)}
                className="w-32"
              />
            </div>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="description">Descripción de la carga</Label>
            <Textarea
              id="description"
              rows={3}
              required
              placeholder="Ej. 20 cajas de textiles embalados en pallets, requiere carga techada"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button type="submit" disabled={loading} variant="primary-round" size="pill">
          {loading ? 'Publicando…' : 'Publicar solicitud'}
        </Button>
      </div>

      <div>
        {breakdown ? (
          <CostBreakdown data={breakdown} />
        ) : (
          <div className="flex h-40 items-center justify-center rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
            La estimación aparecerá al completar origen, destino y peso
          </div>
        )}
      </div>
    </form>
  )
}
