import { useMemo, useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useRouter } from 'expo-router'
import { calculateCost } from '@logyx/shared/domain/costs'
import { CARGO_TYPE_LABELS, PERU_CITIES, findCity } from '@logyx/shared/utils/cities'
import { createShipmentRequestSchema } from '@logyx/shared/schemas/shipment'
import type { CargoType } from '@logyx/shared/types/domain'
import { supabase } from '@/lib/supabase/client'
import { useOrg } from '@/lib/hooks/use-org'
import { CostBreakdown } from '@/components/cost-breakdown'
import { Picker } from '@/components/picker'

const CITY_OPTIONS = PERU_CITIES.map((c) => ({ value: c.name, label: `${c.name} (${c.region})` }))
const CARGO_OPTIONS = (Object.entries(CARGO_TYPE_LABELS) as [CargoType, string][]).map(
  ([value, label]) => ({ value, label }),
)

const inputClass = 'w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm'

export default function NewRequestScreen() {
  const router = useRouter()
  const { org } = useOrg()
  const [originCity, setOriginCity] = useState('Lima')
  const [originDetail, setOriginDetail] = useState('')
  const [destinationCity, setDestinationCity] = useState('Arequipa')
  const [destinationDetail, setDestinationDetail] = useState('')
  const [weightText, setWeightText] = useState('500')
  const [cargoType, setCargoType] = useState<CargoType>('general')
  const [description, setDescription] = useState('')
  const [dateText, setDateText] = useState('')
  const [timeText, setTimeText] = useState('09:00')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const weightKg = Number(weightText) || 0

  const breakdown = useMemo(() => {
    const origin = findCity(originCity)
    const destination = findCity(destinationCity)
    if (!origin || !destination || originCity === destinationCity || weightKg <= 0) return null
    return calculateCost(origin.point, destination.point, weightKg, cargoType)
  }, [originCity, destinationCity, weightKg, cargoType])

  async function handleSubmit() {
    setError(null)
    if (!org) return

    const origin = findCity(originCity)
    const destination = findCity(destinationCity)
    if (!origin || !destination) return
    if (originCity === destinationCity) {
      setError('El origen y el destino deben ser distintos')
      return
    }

    const requiredDate = new Date(`${dateText}T${timeText}:00`)
    if (Number.isNaN(requiredDate.getTime())) {
      setError('Fecha u hora inválida (usa formato AAAA-MM-DD y HH:MM)')
      return
    }

    const parsed = createShipmentRequestSchema.safeParse({
      originAddress: originDetail ? `${originDetail}, ${originCity}` : originCity,
      origin: origin.point,
      destinationAddress: destinationDetail
        ? `${destinationDetail}, ${destinationCity}`
        : destinationCity,
      destination: destination.point,
      weightKg,
      cargoType,
      cargoDescription: description,
      requiredDate: requiredDate.toISOString(),
    })

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Revisa los datos del formulario')
      return
    }

    setLoading(true)
    const { data: created, error: insertError } = await supabase
      .from('shipment_requests')
      .insert({
        requester_org_id: org.id,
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

    setLoading(false)

    if (insertError || !created) {
      setError('No se pudo publicar la solicitud. Intenta de nuevo.')
      return
    }

    router.replace(`/shipments/${created.id}`)
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-gray-50"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerClassName="p-5 pb-12" keyboardShouldPersistTaps="handled">
        <View className="space-y-4">
          <Picker label="Ciudad de origen" value={originCity} options={CITY_OPTIONS} onChange={setOriginCity} />
          <View>
            <Text className="mb-1 text-sm font-medium text-gray-700">Dirección de origen</Text>
            <TextInput
              className={inputClass}
              placeholder="Av. Industrial 123"
              value={originDetail}
              onChangeText={setOriginDetail}
            />
          </View>
          <Picker label="Ciudad de destino" value={destinationCity} options={CITY_OPTIONS} onChange={setDestinationCity} />
          <View>
            <Text className="mb-1 text-sm font-medium text-gray-700">Dirección de destino</Text>
            <TextInput
              className={inputClass}
              placeholder="Jr. Comercio 456"
              value={destinationDetail}
              onChangeText={setDestinationDetail}
            />
          </View>
          <View>
            <Text className="mb-1 text-sm font-medium text-gray-700">Peso (kg)</Text>
            <TextInput
              className={inputClass}
              keyboardType="numeric"
              value={weightText}
              onChangeText={setWeightText}
            />
          </View>
          <Picker
            label="Tipo de carga"
            value={cargoType}
            options={CARGO_OPTIONS}
            onChange={(v) => setCargoType(v as CargoType)}
          />
          <View className="flex-row gap-3">
            <View className="flex-1">
              <Text className="mb-1 text-sm font-medium text-gray-700">Fecha de recojo</Text>
              <TextInput
                className={inputClass}
                placeholder="2026-06-20"
                value={dateText}
                onChangeText={setDateText}
              />
            </View>
            <View className="w-28">
              <Text className="mb-1 text-sm font-medium text-gray-700">Hora</Text>
              <TextInput
                className={inputClass}
                placeholder="09:00"
                value={timeText}
                onChangeText={setTimeText}
              />
            </View>
          </View>
          <View>
            <Text className="mb-1 text-sm font-medium text-gray-700">Descripción de la carga</Text>
            <TextInput
              className={`${inputClass} h-20`}
              multiline
              textAlignVertical="top"
              placeholder="Ej. 20 cajas de textiles embalados en pallets"
              value={description}
              onChangeText={setDescription}
            />
          </View>

          {breakdown && <CostBreakdown data={breakdown} />}

          {error && <Text className="text-sm text-red-500">{error}</Text>}

          <TouchableOpacity
            className="w-full rounded-xl bg-brand-600 py-3"
            onPress={handleSubmit}
            disabled={loading}
          >
            <Text className="text-center text-sm font-semibold text-white">
              {loading ? 'Publicando…' : 'Publicar solicitud'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
