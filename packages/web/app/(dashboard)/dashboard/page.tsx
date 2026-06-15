import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { formatCurrency, formatRating } from '@logyx/shared/utils/format'
import { ratingLabel } from '@logyx/shared/domain/reputation'
import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { getUserOrg } from '@/lib/auth/org'

export const metadata: Metadata = { title: 'Inicio' }

const ACTIVE: ShipmentStatus[] = ['matched', 'pending', 'picked_up', 'in_transit']

function Stat({ label, value, hint }: { label: string; value: string; hint?: string | undefined }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</p>
      <p className="mt-1 text-2xl font-bold text-gray-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-gray-500">{hint}</p>}
    </div>
  )
}

export default async function DashboardPage() {
  const { supabase, user, org } = await getUserOrg()
  if (!user || !org) redirect('/login')

  const rating = org.rating ?? 0

  const stats: { label: string; value: string; hint?: string }[] = []

  if (org.type === 'carrier') {
    const { data: shipments } = await supabase
      .from('shipments')
      .select('status, shipment_offers(offered_price)')
      .order('id', { ascending: false })

    const list = shipments ?? []
    const active = list.filter((s) => ACTIVE.includes(s.status)).length
    const delivered = list.filter((s) => s.status === 'delivered')
    const earnings = delivered.reduce(
      (sum, s) => sum + (s.shipment_offers?.offered_price ?? 0),
      0,
    )
    stats.push(
      { label: 'Envíos en curso', value: String(active) },
      { label: 'Entregados', value: String(delivered.length) },
      { label: 'Ingresos por entregas', value: formatCurrency(earnings), hint: 'Suma de ofertas aceptadas y entregadas' },
    )
  } else {
    const { data: requests } = await supabase
      .from('shipment_requests')
      .select('status, total_cost_estimate')

    const list = requests ?? []
    const open = list.filter((r) => r.status === 'open').length
    const active = list.filter((r) => ACTIVE.includes(r.status)).length
    const delivered = list.filter((r) => r.status === 'delivered')
    const spend = delivered.reduce((sum, r) => sum + (r.total_cost_estimate ?? 0), 0)
    stats.push(
      { label: 'Solicitudes abiertas', value: String(open) },
      { label: 'Envíos en curso', value: String(active) },
      { label: 'Entregados', value: String(delivered.length) },
      { label: 'Costo estimado acumulado', value: formatCurrency(spend), hint: 'Envíos entregados' },
    )
  }

  return (
    <div className="p-6">
      <h1 className="mb-1 text-2xl font-bold text-gray-900">Hola, {org.name}</h1>
      <p className="mb-6 text-sm text-gray-500">Resumen de tu actividad en LOGYX.</p>

      <div className="grid max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Reputación" value={formatRating(rating)} hint={ratingLabel(rating)} />
        {stats.map((s) => (
          <Stat key={s.label} label={s.label} value={s.value} hint={s.hint} />
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/shipments"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          {org.type === 'carrier' ? 'Ver mis envíos' : 'Ver mis solicitudes'}
        </Link>
        <Link
          href="/marketplace"
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Ir al marketplace
        </Link>
      </div>
    </div>
  )
}
