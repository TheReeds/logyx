import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { formatCurrency, formatRating } from '@logyx/shared/utils/format'
import { ratingLabel } from '@logyx/shared/domain/reputation'
import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { SHIPMENT_STATUS_LABELS } from '@logyx/shared/utils/status'
import { getUserOrg } from '@/lib/auth/org'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { StatusChart } from '@/components/dashboard/status-chart'
import { ArrowRight, Package, Star, Truck, TrendingUp, CircleDollarSign } from 'lucide-react'

export const metadata: Metadata = { title: 'Inicio' }

const ACTIVE: ShipmentStatus[] = ['matched', 'pending', 'picked_up', 'in_transit']

const STAT_ICONS: Record<string, React.ReactNode> = {
  'Reputación': <Star className="h-4 w-4 text-amber-500" />,
  'Solicitudes abiertas': <Package className="h-4 w-4 text-blue-500" />,
  'Envíos en curso': <Truck className="h-4 w-4 text-amber-500" />,
  'Entregados': <TrendingUp className="h-4 w-4 text-green-500" />,
  'Ingresos por entregas': <CircleDollarSign className="h-4 w-4 text-green-500" />,
  'Costo estimado acumulado': <CircleDollarSign className="h-4 w-4 text-blue-500" />,
}

export default async function DashboardPage() {
  const { supabase, user, org } = await getUserOrg()
  if (!user || !org) redirect('/login')

  const rating = org.rating ?? 0

  const stats: { label: string; value: string; hint?: string }[] = []
  let chartData: { status: string; label: string; count: number }[] = []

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
    const counts: Record<string, number> = {}
    for (const s of list) {
      counts[s.status] = (counts[s.status] ?? 0) + 1
    }
    chartData = Object.entries(counts)
      .filter(([, c]) => c > 0)
      .map(([status, count]) => ({ status, label: SHIPMENT_STATUS_LABELS[status as ShipmentStatus] ?? status, count }))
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
    const counts: Record<string, number> = {}
    for (const r of list) {
      counts[r.status] = (counts[r.status] ?? 0) + 1
    }
    chartData = Object.entries(counts)
      .filter(([, c]) => c > 0)
      .map(([status, count]) => ({ status, label: SHIPMENT_STATUS_LABELS[status as ShipmentStatus] ?? status, count }))
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">Hola, {org.name}</h1>
        <p className="text-sm text-muted-foreground">Resumen de tu actividad en LOGYX.</p>
      </div>

      <div className="grid max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Reputación</CardTitle>
            {STAT_ICONS['Reputación']}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatRating(rating)}</div>
            <p className="mt-1 text-xs text-muted-foreground">
              <Badge variant={rating >= 4 ? 'success' : rating >= 3 ? 'warning' : 'neutral'} className="text-[10px]">
                {ratingLabel(rating)}
              </Badge>
            </p>
          </CardContent>
        </Card>
        {stats.map((s) => (
          <Card key={s.label}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{s.label}</CardTitle>
              {STAT_ICONS[s.label]}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{s.value}</div>
              {s.hint && <p className="mt-1 text-xs text-muted-foreground">{s.hint}</p>}
            </CardContent>
          </Card>
        ))}
      </div>

      <StatusChart data={chartData} />

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/shipments">
          <Button>
            {org.type === 'carrier' ? 'Ver mis envíos' : 'Ver mis solicitudes'}
            <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </Link>
        <Link href="/marketplace">
          <Button variant="outline">
            Ir al marketplace
          </Button>
        </Link>
      </div>
    </div>
  )
}
