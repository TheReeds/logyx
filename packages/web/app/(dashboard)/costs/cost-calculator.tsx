'use client'

import { useEffect, useMemo, useState } from 'react'
import { calculateCost } from '@logyx/shared/domain/costs'
import { PERU_CITIES, CARGO_TYPE_LABELS, findCity } from '@logyx/shared/utils/cities'
import { formatDuration, type RouteResult } from '@logyx/shared/utils/route'
import type { CargoType } from '@logyx/shared/types/domain'
import { createClient } from '@/lib/supabase/client'
import { CostBreakdown } from '@/components/cost-breakdown'
import { RouteMap } from '@/components/route-map'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { MapPin, Scale, Box, Navigation, Clock, AlertCircle } from 'lucide-react'

export function CostCalculator() {
  const [originCity, setOriginCity] = useState('Lima')
  const [destinationCity, setDestinationCity] = useState('Arequipa')
  const [weightKg, setWeightKg] = useState(1000)
  const [cargoType, setCargoType] = useState<CargoType>('general')
  const [route, setRoute] = useState<RouteResult | null>(null)

  const origin = findCity(originCity)
  const destination = findCity(destinationCity)
  const validPair = !!origin && !!destination && originCity !== destinationCity

  // Distancia/tiempo reales (ORS) al cambiar el par origen-destino
  useEffect(() => {
    setRoute(null)
    if (!origin || !destination || originCity === destinationCity) return
    let active = true
    const supabase = createClient()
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
    <div className="w-full space-y-6">
      {/* 2-Column Responsive Dashboard */}
      <div className="grid gap-6 md:grid-cols-12 items-start">
        {/* Left Side: Inputs Card (5-cols) */}
        <div className="md:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm space-y-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">Parámetros de Envío</h3>
          </div>

          <div className="relative space-y-5">
            {/* Visual Route Connector Line */}
            <div className="absolute left-[17px] top-[30px] bottom-[30px] w-0.5 border-l-2 border-dashed border-slate-200 pointer-events-none" />

            {/* Origin Selector */}
            <div className="space-y-1.5 relative pl-1">
              <Label htmlFor="origin" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 font-bold border border-blue-100">
                  <MapPin className="h-3 w-3" />
                </span>
                Origen
              </Label>
              <Select value={originCity} onValueChange={setOriginCity}>
                <SelectTrigger id="origin" className="h-10 border border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 focus:bg-white focus:ring-primary/20 rounded-lg text-xs font-bold text-slate-700">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PERU_CITIES.map((c) => (
                    <SelectItem key={c.name} value={c.name} className="text-xs font-bold text-slate-700">
                      {c.name} ({c.region})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Destination Selector */}
            <div className="space-y-1.5 relative pl-1">
              <Label htmlFor="destination" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 font-bold border border-emerald-100">
                  <MapPin className="h-3 w-3" />
                </span>
                Destino
              </Label>
              <Select value={destinationCity} onValueChange={setDestinationCity}>
                <SelectTrigger id="destination" className="h-10 border border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 focus:bg-white focus:ring-primary/20 rounded-lg text-xs font-bold text-slate-700">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PERU_CITIES.map((c) => (
                    <SelectItem key={c.name} value={c.name} className="text-xs font-bold text-slate-700">
                      {c.name} ({c.region})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Weight & Cargo Type Form Grid */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="weight" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Scale className="h-3.5 w-3.5 text-slate-400" />
                Peso (kg)
              </Label>
              <div className="relative">
                <Input
                  id="weight"
                  type="number"
                  min={1}
                  max={30000}
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="h-10 pr-8 border border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 focus:bg-white focus:ring-primary/20 rounded-lg text-xs font-bold text-slate-700"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 uppercase">
                  kg
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cargoType" className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Box className="h-3.5 w-3.5 text-slate-400" />
                Tipo de Carga
              </Label>
              <Select value={cargoType} onValueChange={(v) => setCargoType(v as CargoType)}>
                <SelectTrigger id="cargoType" className="h-10 border border-slate-200 bg-slate-50/50 hover:bg-slate-50 hover:border-slate-300 focus:bg-white focus:ring-primary/20 rounded-lg text-xs font-bold text-slate-700">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.entries(CARGO_TYPE_LABELS) as [CargoType, string][]).map(([value, label]) => (
                    <SelectItem key={value} value={value} className="text-xs font-bold text-slate-700">
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Right Side: Cost Breakdown & Route telemetry (7-cols) */}
        <div className="md:col-span-7 space-y-4">
          {breakdown ? (
            <div className="space-y-4">
              <CostBreakdown data={breakdown} />
              
              {/* Telemetry metadata block */}
              <div className="flex flex-wrap items-center gap-3 bg-slate-50 border border-slate-200/60 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold bg-white border border-slate-200/50 rounded-lg px-2.5 py-1">
                  <Navigation className="h-3.5 w-3.5 text-blue-500" />
                  <span>Ruta por carretera</span>
                </div>
                
                <span className="text-[10px] text-slate-400 font-bold">•</span>
                
                <p className="text-xs font-semibold text-slate-600">
                  {route ? (
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      Tiempo estimado: <strong className="text-slate-800">{formatDuration(route.duration_min)}</strong>
                    </span>
                  ) : (
                    <span className="text-slate-400 animate-pulse">Calculando ruta vial exacta…</span>
                  )}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white p-8 text-center min-h-[300px]">
              <AlertCircle className="h-10 w-10 text-slate-300 mb-3" />
              <p className="text-xs font-bold text-slate-600">
                {originCity === destinationCity
                  ? 'Elige un origen y destino distintos'
                  : 'Completa los datos de envío'}
              </p>
              <p className="text-[10px] text-slate-400 mt-1 font-medium max-w-[240px]">
                Selecciona las ciudades de origen y destino para calcular la cotización estimada de flete.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Full-width Map section */}
      {validPair && origin && destination && (
        <div className="border border-slate-200/80 bg-white p-1 rounded-2xl shadow-sm overflow-hidden">
          <RouteMap origin={origin.point} destination={destination.point} />
        </div>
      )}
    </div>
  )
}
