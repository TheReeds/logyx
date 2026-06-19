import { useCallback, useState } from 'react'
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { VEHICLE_TYPES, VEHICLE_TYPE_LABELS, PERU_CITIES } from '@logyx/shared/utils/cities'
import { carrierProfileSchema } from '@logyx/shared/schemas/carrier'
import { supabase } from '@/lib/supabase/client'
import { useOrg } from '@/lib/hooks/use-org'

function Chip({ active, label, onPress }: { active: boolean; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      className={`rounded-full border px-3 py-1 ${active ? 'border-brand-600 bg-brand-50' : 'border-gray-300'}`}
    >
      <Text className={`text-xs ${active ? 'font-semibold text-brand-700' : 'text-gray-600'}`}>{label}</Text>
    </TouchableOpacity>
  )
}

export default function FleetScreen() {
  const { org } = useOrg()
  const [loaded, setLoaded] = useState(false)
  const [fleetSize, setFleetSize] = useState('1')
  const [capacityKg, setCapacityKg] = useState('0')
  const [baseRate, setBaseRate] = useState('')
  const [vehicleTypes, setVehicleTypes] = useState<string[]>([])
  const [serviceZones, setServiceZones] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (!org) return
    const { data } = await supabase
      .from('carriers')
      .select('fleet_size, capacity_kg, base_rate_per_km, vehicle_types, service_zones')
      .eq('organization_id', org.id)
      .maybeSingle()
    if (data) {
      setFleetSize(String(data.fleet_size))
      setCapacityKg(String(data.capacity_kg))
      setBaseRate(data.base_rate_per_km != null ? String(data.base_rate_per_km) : '')
      setVehicleTypes(data.vehicle_types)
      setServiceZones(data.service_zones)
    }
    setLoaded(true)
  }, [org])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  function toggle(list: string[], setList: (v: string[]) => void, value: string) {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value])
  }

  async function submit() {
    if (!org) return
    const parsed = carrierProfileSchema.safeParse({
      fleetSize: Number(fleetSize),
      capacityKg: Number(capacityKg),
      baseRatePerKm: baseRate.trim() === '' ? null : Number(baseRate),
      vehicleTypes,
      serviceZones,
      active: true,
    })
    if (!parsed.success) {
      Alert.alert('Revisa los datos', parsed.error.issues[0]?.message ?? 'Datos inválidos')
      return
    }
    setBusy(true)
    const { error } = await supabase.from('carriers').upsert({
      organization_id: org.id,
      fleet_size: parsed.data.fleetSize,
      capacity_kg: parsed.data.capacityKg,
      base_rate_per_km: parsed.data.baseRatePerKm ?? null,
      vehicle_types: parsed.data.vehicleTypes,
      service_zones: parsed.data.serviceZones,
      active: parsed.data.active,
    })
    setBusy(false)
    if (error) {
      Alert.alert('Error', error.message)
      return
    }
    Alert.alert('Listo', 'Tu perfil de flota fue guardado.')
  }

  if (!loaded) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  return (
    <ScrollView className="flex-1 bg-gray-50" contentContainerClassName="p-5 pb-12">
      <Text className="text-2xl font-bold text-gray-900">Mi flota</Text>
      <Text className="mb-5 mt-1 text-sm text-gray-500">
        Completa tu perfil para recibir mejores cargas y que las PYMEs vean tu capacidad.
      </Text>

      <View className="gap-4 rounded-xl border border-gray-200 bg-white p-4">
        <View>
          <Text className="mb-1 text-sm text-gray-700">Nº de vehículos</Text>
          <TextInput
            value={fleetSize}
            onChangeText={setFleetSize}
            keyboardType="number-pad"
            className="rounded-lg border border-gray-300 p-2 text-sm"
          />
        </View>
        <View>
          <Text className="mb-1 text-sm text-gray-700">Capacidad total (kg)</Text>
          <TextInput
            value={capacityKg}
            onChangeText={setCapacityKg}
            keyboardType="numeric"
            className="rounded-lg border border-gray-300 p-2 text-sm"
          />
        </View>
        <View>
          <Text className="mb-1 text-sm text-gray-700">Tarifa por km (S/, opcional)</Text>
          <TextInput
            value={baseRate}
            onChangeText={setBaseRate}
            keyboardType="numeric"
            className="rounded-lg border border-gray-300 p-2 text-sm"
          />
        </View>

        <View>
          <Text className="mb-2 text-sm text-gray-700">Tipos de vehículo</Text>
          <View className="flex-row flex-wrap gap-2">
            {VEHICLE_TYPES.map((t) => (
              <Chip
                key={t}
                active={vehicleTypes.includes(t)}
                label={VEHICLE_TYPE_LABELS[t]}
                onPress={() => toggle(vehicleTypes, setVehicleTypes, t)}
              />
            ))}
          </View>
        </View>

        <View>
          <Text className="mb-2 text-sm text-gray-700">Zonas de servicio</Text>
          <View className="flex-row flex-wrap gap-2">
            {PERU_CITIES.map((c) => (
              <Chip
                key={c.name}
                active={serviceZones.includes(c.name)}
                label={c.name}
                onPress={() => toggle(serviceZones, setServiceZones, c.name)}
              />
            ))}
          </View>
        </View>

        <TouchableOpacity className="rounded-xl bg-brand-600 py-2.5" disabled={busy} onPress={submit}>
          <Text className="text-center text-sm font-semibold text-white">
            {busy ? 'Guardando…' : 'Guardar flota'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  )
}
