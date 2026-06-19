'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { VEHICLE_TYPES, VEHICLE_TYPE_LABELS, PERU_CITIES } from '@logyx/shared/utils/cities'
import { carrierProfileSchema } from '@logyx/shared/schemas/carrier'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Truck, Scale, DollarSign, MapPin, Check, Eye, EyeOff, ShieldCheck, Activity } from 'lucide-react'

interface FleetInitial {
  fleetSize: number
  capacityKg: number
  baseRatePerKm: number | null
  vehicleTypes: string[]
  serviceZones: string[]
  active: boolean
}

function SelectableChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'relative inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-200',
        active
          ? 'border-primary bg-primary/5 text-primary shadow-sm'
          : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
    >
      {active && <Check className="h-3 w-3 text-primary animate-in zoom-in duration-200" />}
      {children}
    </button>
  )
}

export function FleetForm({ orgId, initial }: { orgId: string; initial: FleetInitial }) {
  const router = useRouter()
  const [fleetSize, setFleetSize] = useState(String(initial.fleetSize))
  const [capacityKg, setCapacityKg] = useState(String(initial.capacityKg))
  const [baseRate, setBaseRate] = useState(initial.baseRatePerKm != null ? String(initial.baseRatePerKm) : '')
  const [vehicleTypes, setVehicleTypes] = useState<string[]>(initial.vehicleTypes)
  const [serviceZones, setServiceZones] = useState<string[]>(initial.serviceZones)
  const [active, setActive] = useState(initial.active)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function toggle(list: string[], setList: (v: string[]) => void, value: string) {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value])
  }

  async function submit() {
    setError(null)
    const parsed = carrierProfileSchema.safeParse({
      fleetSize: Number(fleetSize),
      capacityKg: Number(capacityKg),
      baseRatePerKm: baseRate.trim() === '' ? null : Number(baseRate),
      vehicleTypes,
      serviceZones,
      active,
    })
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Revisa los datos del formulario.')
      toast.error('Datos inválidos', { description: parsed.error.issues[0]?.message })
      return
    }

    setBusy(true)
    const supabase = createClient()
    const { error: upErr } = await supabase.from('carriers').upsert({
      organization_id: orgId,
      fleet_size: parsed.data.fleetSize,
      capacity_kg: parsed.data.capacityKg,
      base_rate_per_km: parsed.data.baseRatePerKm ?? null,
      vehicle_types: parsed.data.vehicleTypes,
      service_zones: parsed.data.serviceZones,
      active: parsed.data.active,
    })
    setBusy(false)
    if (upErr) {
      setError(upErr.message)
      toast.error('Error al guardar', { description: upErr.message })
      return
    }
    toast.success('Perfil de flota guardado', { description: 'Los cambios están vigentes en tiempo real.' })
    router.refresh()
  }

  const formattedTotalCapacity = () => {
    const num = Number(capacityKg) || 0
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)} toneladas`
    }
    return `${num} kg`
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px] w-full">
      <div className="space-y-6">
        {error && (
          <div className="rounded-lg bg-destructive/5 border border-destructive/20 p-4 text-sm font-semibold text-destructive">
            {error}
          </div>
        )}

        {/* Card 1: Vehículos y Tarifas */}
        <Card className="border border-border shadow-sm bg-card">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-sm font-black text-foreground uppercase tracking-wider">
              <Truck className="h-4 w-4 text-primary" />
              Vehículos y Capacidad
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-0.5">
              Define el tamaño general, capacidad de peso total y la tarifa base estimada.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="fleet-size" className="text-xs font-bold text-muted-foreground">Nº de vehículos</Label>
                <div className="relative">
                  <Input
                    id="fleet-size"
                    type="number"
                    min={0}
                    value={fleetSize}
                    onChange={(e) => setFleetSize(e.target.value)}
                    className="pr-12 text-sm font-semibold text-foreground"
                  />
                  <span className="absolute right-3.5 top-2.5 text-xs font-bold text-muted-foreground">und.</span>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="capacity" className="text-xs font-bold text-muted-foreground">Capacidad total (kg)</Label>
                <div className="relative">
                  <Input
                    id="capacity"
                    type="number"
                    min={0}
                    value={capacityKg}
                    onChange={(e) => setCapacityKg(e.target.value)}
                    className="pr-10 text-sm font-semibold text-foreground"
                  />
                  <span className="absolute right-3.5 top-2.5 text-xs font-bold text-muted-foreground">kg</span>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="rate" className="text-xs font-bold text-muted-foreground">Tarifa base / km</Label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs font-bold text-muted-foreground">S/</span>
                  <Input
                    id="rate"
                    type="number"
                    min={0}
                    step="0.01"
                    value={baseRate}
                    onChange={(e) => setBaseRate(e.target.value)}
                    className="pl-8 text-sm font-semibold text-foreground"
                    placeholder="Opcional"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 2: Tipos de Vehículo */}
        <Card className="border border-border shadow-sm bg-card">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-sm font-black text-foreground uppercase tracking-wider">
              <Scale className="h-4 w-4 text-primary" />
              Tipos de Vehículo habilitados
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-0.5">
              Elige todas las categorías de transporte que operan en tu flota actual.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2.5">
              {VEHICLE_TYPES.map((t) => (
                <SelectableChip
                  key={t}
                  active={vehicleTypes.includes(t)}
                  onClick={() => toggle(vehicleTypes, setVehicleTypes, t)}
                >
                  {VEHICLE_TYPE_LABELS[t]}
                </SelectableChip>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Card 3: Zonas de Cobertura */}
        <Card className="border border-border shadow-sm bg-card">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-sm font-black text-foreground uppercase tracking-wider">
              <MapPin className="h-4 w-4 text-primary" />
              Zonas de Servicio
            </CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-0.5">
              Selecciona los departamentos y ciudades del Perú donde prestas servicio de transporte.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {PERU_CITIES.map((c) => (
                <SelectableChip
                  key={c.name}
                  active={serviceZones.includes(c.name)}
                  onClick={() => toggle(serviceZones, setServiceZones, c.name)}
                >
                  {c.name}
                </SelectableChip>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right Column: Fleet Profile Status Panel */}
      <div className="space-y-6">
        <Card className="border border-border shadow-sm bg-card sticky top-24">
          <CardHeader className="pb-4 border-b border-border">
            <CardTitle className="flex items-center gap-2 text-sm font-black text-foreground uppercase tracking-wider">
              <Activity className="h-4 w-4 text-primary" />
              Perfil de Flota
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-5 space-y-6">
            {/* Toggle Switch */}
            <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-slate-50/50">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-foreground">Disponibilidad</p>
                <p className="text-[10px] text-muted-foreground leading-snug">
                  {active ? 'Público: Visible para PYMEs' : 'Oculto: Fuera de servicio'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActive(!active)}
                className={cn(
                  "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                  active ? "bg-primary" : "bg-slate-300"
                )}
              >
                <span
                  className={cn(
                    "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                    active ? "translate-x-5" : "translate-x-0"
                  )}
                />
              </button>
            </div>

            {/* Quick Metrics */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-muted-foreground">Flota total</span>
                <span className="font-bold text-foreground">{fleetSize} vehículo{Number(fleetSize) === 1 ? '' : 's'}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-muted-foreground">Capacidad total</span>
                <span className="font-bold text-foreground">{formattedTotalCapacity()}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-muted-foreground">Tarifa por km</span>
                <span className="font-bold text-foreground">
                  {baseRate.trim() ? `S/ ${Number(baseRate).toFixed(2)}` : 'No definida'}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-muted-foreground">Zonas de servicio</span>
                <span className="font-bold text-foreground">{serviceZones.length} ciudad{serviceZones.length === 1 ? 'es' : 'es'}</span>
              </div>
            </div>

            <div className="rounded-xl border border-border p-3.5 bg-slate-50/50 space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-primary">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Score de Coincidencia</span>
              </div>
              <p className="text-[10px] text-muted-foreground leading-normal">
                {active
                  ? 'Tu flota está activa. Cumples los requisitos para recibir asignaciones automáticas de carga.'
                  : 'Tu flota está oculta. Actívala para recibir propuestas de carga de clientes y PYMEs en LOGYX.'}
              </p>
            </div>

            <Button
              type="button"
              onClick={submit}
              disabled={busy}
              variant="primary-round"
              size="pill"
              className="w-full justify-center text-xs font-bold py-5"
            >
              {busy ? 'Guardando flota…' : 'Guardar y actualizar'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
