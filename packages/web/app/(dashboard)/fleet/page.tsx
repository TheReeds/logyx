import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getUserOrg } from '@/lib/auth/org'
import { FleetForm } from './fleet-form'

export const metadata: Metadata = { title: 'Mi flota' }

export default async function FleetPage() {
  const { supabase, user, org } = await getUserOrg()
  if (!user || !org) redirect('/login')
  if (org.type !== 'carrier') redirect('/dashboard')

  const { data: carrier } = await supabase
    .from('carriers')
    .select('fleet_size, capacity_kg, base_rate_per_km, vehicle_types, service_zones, active')
    .eq('organization_id', org.id)
    .maybeSingle()

  return (
    <div className="p-8 space-y-6 w-full">
      <div className="mb-6">
        <h1 className="text-2xl font-black tracking-tight text-foreground">Mi flota</h1>
        <p className="text-sm text-muted-foreground">
          Completa tu perfil para que las PYMEs vean tu capacidad y para recibir mejores cargas.
        </p>
      </div>
      <FleetForm
        orgId={org.id}
        initial={{
          fleetSize: carrier?.fleet_size ?? 1,
          capacityKg: carrier?.capacity_kg ?? 0,
          baseRatePerKm: carrier?.base_rate_per_km ?? null,
          vehicleTypes: carrier?.vehicle_types ?? [],
          serviceZones: carrier?.service_zones ?? [],
          active: carrier?.active ?? true,
        }}
      />
    </div>
  )
}
