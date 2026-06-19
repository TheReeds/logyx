import { useEffect, useMemo, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { calculateCost } from '@logyx/shared/domain/costs'
import { CARGO_TYPE_LABELS, PERU_CITIES, findCity } from '@logyx/shared/utils/cities'
import { formatDuration, type RouteResult } from '@logyx/shared/utils/route'
import type { CargoType } from '@logyx/shared/types/domain'
import { supabase } from '@/lib/supabase/client'
import { CostBreakdown } from '@/components/cost-breakdown'
import { RouteMap } from '@/components/route-map'
import { Picker } from '@/components/picker'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'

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
  const [route, setRoute] = useState<RouteResult | null>(null)

  const origin = findCity(originCity)
  const destination = findCity(destinationCity)
  const validPair = !!origin && !!destination && originCity !== destinationCity

  useEffect(() => {
    setRoute(null)
    if (!origin || !destination || originCity === destinationCity) return
    let active = true
    supabase.functions
      .invoke('ors-route', { body: { origin: origin.point, destination: destination.point } })
      .then(({ data, error }) => {
        if (!active) return
        if (error || !data || (data as { error?: string }).error) return
        setRoute(data as RouteResult)
      })
    return () => {
      active = false
    }
  }, [originCity, destinationCity])

  const breakdown = useMemo(() => {
    if (!origin || !destination || originCity === destinationCity || weightKg <= 0) return null
    return calculateCost(origin.point, destination.point, weightKg, cargoType, route?.distance_km)
  }, [originCity, destinationCity, weightKg, cargoType, route])

  return (
    <ScrollView className="flex-1 bg-slate-50/50" contentContainerClassName="p-5 pb-12">
      {/* Header Subtitle */}
      <View className="mb-5">
        <Text className="text-xs font-semibold text-slate-400">
          Estima el costo logístico y la telemetría antes de publicar tu carga.
        </Text>
      </View>

      {/* Main Parameters Card */}
      <Card className="mb-5">
        <CardContent className="pt-5 px-4 pb-5 space-y-4">
          
          {/* Route Section with Visual Connector */}
          <View className="relative pl-7 space-y-4">
            {/* Visual dashed connector line */}
            <View className="absolute left-[7px] top-[18px] bottom-[18px] w-px border-l border-dashed border-slate-300" />
            
            {/* Start point dot */}
            <View className="absolute left-[3px] top-[12px] h-2.5 w-2.5 rounded-full bg-brand-500 border-2 border-white shadow-sm" />
            
            <Picker
              label="Origen del envío"
              value={originCity}
              options={CITY_OPTIONS}
              onChange={setOriginCity}
            />
            
            {/* End point dot */}
            <View className="absolute left-[3px] bottom-[12px] h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-white shadow-sm" />
            
            <Picker
              label="Destino del envío"
              value={destinationCity}
              options={CITY_OPTIONS}
              onChange={setDestinationCity}
            />
          </View>

          {/* Weight Input (numeric) */}
          <Input
            label="Peso total (kg)"
            placeholder="Ej. 1500"
            keyboardType="numeric"
            value={weightText}
            onChangeText={setWeightText}
          />

          {/* Cargo Type Picker */}
          <Picker
            label="Tipo de carga"
            value={cargoType}
            options={CARGO_OPTIONS}
            onChange={(v) => setCargoType(v as CargoType)}
          />
        </CardContent>
      </Card>

      {/* Results / Empty state */}
      {breakdown ? (
        <View className="space-y-4">
          <CostBreakdown data={breakdown} />
          
          {/* Route Telemetry Box */}
          <View className="bg-slate-100/60 border border-slate-200/50 p-4 rounded-2xl flex-row items-start gap-3">
            <Text className="text-lg mt-0.5">📍</Text>
            <View className="flex-1">
              <Text className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Telemetría de la ruta</Text>
              <Text className="text-xs font-semibold text-slate-700 mt-1">
                {route
                  ? `Distancia por carretera: ${route.distance_km} km · Duración: ${formatDuration(route.duration_min)}.`
                  : 'Calculando distancia real por carretera (ORS)…'}
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <View className="items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-8">
          <Text className="text-2xl mb-2">📊</Text>
          <Text className="text-center text-xs font-semibold text-slate-400 leading-relaxed">
            {originCity === destinationCity
              ? 'Por favor elige un origen y destino diferentes'
              : 'Completa los datos arriba para ver el desglose estimado'}
          </Text>
        </View>
      )}

      {/* Map rendering */}
      {validPair && origin && destination && (
        <View className="mt-5 rounded-2xl overflow-hidden border border-slate-200/60 shadow-sm bg-white p-1">
          <RouteMap origin={origin.point} destination={destination.point} />
        </View>
      )}
    </ScrollView>
  )
}
