import { useMemo, useState } from 'react'
import { ScrollView, Text, TextInput, View } from 'react-native'
import { calculateCost } from '@logyx/shared/domain/costs'
import { CARGO_TYPE_LABELS, PERU_CITIES, findCity } from '@logyx/shared/utils/cities'
import type { CargoType } from '@logyx/shared/types/domain'
import { CostBreakdown } from '@/components/cost-breakdown'
import { Picker } from '@/components/picker'

const CITY_OPTIONS = PERU_CITIES.map((c) => ({ value: c.name, label: `${c.name} (${c.region})` }))
const CARGO_OPTIONS = (Object.entries(CARGO_TYPE_LABELS) as [CargoType, string][]).map(
  ([value, label]) => ({ value, label }),
)

export default function CostsScreen() {
  const [originCity, setOriginCity] = useState('Lima')
  const [destinationCity, setDestinationCity] = useState('Arequipa')
  const [weightText, setWeightText] = useState('1000')
  const [cargoType, setCargoType] = useState<CargoType>('general')

  const weightKg = Number(weightText) || 0

  const breakdown = useMemo(() => {
    const origin = findCity(originCity)
    const destination = findCity(destinationCity)
    if (!origin || !destination || originCity === destinationCity || weightKg <= 0) return null
    return calculateCost(origin.point, destination.point, weightKg, cargoType)
  }, [originCity, destinationCity, weightKg, cargoType])

  return (
    <ScrollView className="flex-1 bg-gray-50" contentContainerClassName="p-5 pb-12">
      <Text className="mb-1 text-sm text-gray-500">
        Estima el costo logístico antes de publicar tu solicitud.
      </Text>

      <View className="mt-4 space-y-4">
        <Picker label="Origen" value={originCity} options={CITY_OPTIONS} onChange={setOriginCity} />
        <Picker
          label="Destino"
          value={destinationCity}
          options={CITY_OPTIONS}
          onChange={setDestinationCity}
        />
        <View>
          <Text className="mb-1 text-sm font-medium text-gray-700">Peso (kg)</Text>
          <TextInput
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm"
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

        {breakdown ? (
          <CostBreakdown data={breakdown} />
        ) : (
          <View className="items-center rounded-xl border border-dashed border-gray-300 p-6">
            <Text className="text-center text-sm text-gray-400">
              {originCity === destinationCity
                ? 'Elige un origen y destino distintos'
                : 'Completa los datos para ver la estimación'}
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  )
}
