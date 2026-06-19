import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { formatCurrency, formatRating } from '@logyx/shared/utils/format'
import { ratingLabel } from '@logyx/shared/domain/reputation'
import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { getUserOrg } from '@/lib/auth/org'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { VerifyRucCard } from '@/components/verify-ruc-card'
import { KpiCard } from '@/components/dashboard/kpi-card'
import { ProgressBar } from '@/components/ui/progress-bar'
import { ActivityTimeline } from '@/components/dashboard/activity-timeline'
import {
  ArrowRight,
  Star,
  Truck,
  CheckCircle2,
  Zap,
  Fuel,
  Store,
  ChevronDown,
} from 'lucide-react'

export const metadata: Metadata = { title: 'Inicio' }

interface TimelineItem {
  type: 'success' | 'info' | 'warning'
  title: string
  subtitle: string
  time: string
}

const ACTIVE: ShipmentStatus[] = ['matched', 'pending', 'picked_up', 'in_transit']

export default async function DashboardPage() {
  const { supabase, user, org } = await getUserOrg()
  if (!user || !org) redirect('/login')

  const rating = org.rating ?? 0

  let activeCount = 0
  let deliveredCount = 0
  let pendingCount = 0
  let totalCount = 0
  let earnings = 0
  let timelineItems: TimelineItem[] = []

  if (org.type === 'carrier') {
    const { data: shipments } = await supabase
      .from('shipments')
      .select('status, tracking_code, shipment_offers(offered_price), shipment_requests(origin_address, destination_address)')
      .order('id', { ascending: false })

    const list = shipments ?? []
    totalCount = list.length
    activeCount = list.filter((s) => ACTIVE.includes(s.status)).length
    deliveredCount = list.filter((s) => s.status === 'delivered').length
    pendingCount = list.filter((s) => s.status === 'pending').length

    const deliveredShipments = list.filter((s) => s.status === 'delivered')
    earnings = deliveredShipments.reduce(
      (sum, s) => sum + (s.shipment_offers?.offered_price ?? 0),
      0,
    )

    // Map recent DB shipments to timeline items
    list.slice(0, 3).forEach((s) => {
      const dest = s.shipment_requests?.destination_address?.split(',')[0] || 'Destino'
      const orig = s.shipment_requests?.origin_address?.split(',')[0] || 'Origen'
      if (s.status === 'delivered') {
        timelineItems.push({
          type: 'success',
          title: `Pedido #${s.tracking_code} entregado`,
          subtitle: `Destino: ${dest}`,
          time: 'RECIENTE',
        })
      } else if (s.status === 'in_transit' || s.status === 'picked_up') {
        timelineItems.push({
          type: 'info',
          title: `Envío #${s.tracking_code} en ruta`,
          subtitle: `Ruta: ${orig} → ${dest}`,
          time: 'EN CURSO',
        })
      } else if (s.status === 'issue') {
        timelineItems.push({
          type: 'warning',
          title: `Alerta de retraso #${s.tracking_code}`,
          subtitle: `Inconveniente reportado en ruta`,
          time: 'ALERTA',
        })
      } else {
        timelineItems.push({
          type: 'info',
          title: `Nuevo envío asignado #${s.tracking_code}`,
          subtitle: `Ruta: ${orig} → ${dest}`,
          time: 'PENDIENTE',
        })
      }
    })
  } else {
    // PYME / Shipper
    const { data: requests } = await supabase
      .from('shipment_requests')
      .select('status, total_cost_estimate, created_at, origin_address, destination_address')
      .order('id', { ascending: false })

    const list = requests ?? []
    totalCount = list.length
    activeCount = list.filter((r) => ACTIVE.includes(r.status)).length
    deliveredCount = list.filter((r) => r.status === 'delivered').length
    pendingCount = list.filter((r) => r.status === 'open').length

    const deliveredRequests = list.filter((r) => r.status === 'delivered')
    earnings = deliveredRequests.reduce((sum, r) => sum + (r.total_cost_estimate ?? 0), 0)

    // Map recent requests to timeline items
    list.slice(0, 3).forEach((r) => {
      const dest = r.destination_address?.split(',')[0] || 'Destino'
      const orig = r.origin_address?.split(',')[0] || 'Origen'
      if (r.status === 'delivered') {
        timelineItems.push({
          type: 'success',
          title: `Solicitud entregada`,
          subtitle: `Destino: ${dest}`,
          time: 'RECIENTE',
        })
      } else if (ACTIVE.includes(r.status)) {
        timelineItems.push({
          type: 'info',
          title: `Envío en tránsito`,
          subtitle: `Ruta: ${orig} → ${dest}`,
          time: 'EN CURSO',
        })
      } else {
        timelineItems.push({
          type: 'info',
          title: `Solicitud de carga publicada`,
          subtitle: `Esperando ofertas para: ${dest}`,
          time: 'ABIERTA',
        })
      }
    })
  }

  // Pre-fill timeline with mock items from mockup if empty or sparse
  if (timelineItems.length < 3) {
    const defaultMocks: TimelineItem[] = [
      {
        type: 'success',
        title: 'Pedido #LOG-9283 entregado',
        subtitle: 'Destino: Lima, Miraflores',
        time: 'HACE 2 HORAS',
      },
      {
        type: 'info',
        title: 'Nuevo envío asignado',
        subtitle: 'Ruta: Callao → Lince',
        time: 'HACE 5 HORAS',
      },
      {
        type: 'warning',
        title: 'Alerta de retraso',
        subtitle: 'Pedido #LOG-9211 - Tráfico intenso',
        time: 'HACE 8 HORAS',
      },
    ]
    timelineItems = [...timelineItems, ...defaultMocks].slice(0, 3)
  }

  // Calculate percentages for status distribution progress bars
  const totalSafe = totalCount || 1
  const pctDelivered = Math.round((deliveredCount / totalSafe) * 100)
  const pctActive = Math.round((activeCount / totalSafe) * 100)
  const pctPending = Math.round((pendingCount / totalSafe) * 100)
  const efficiency = totalCount > 0 ? Math.round((deliveredCount / totalSafe) * 100) : 98

  return (
    <div className="p-8 space-y-6 w-full">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-foreground">Hola, {org.name}</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Resumen de tu actividad en LOGYX. Gestiona tu flota y operaciones en tiempo real.
        </p>
      </div>

      {!org.verified && <VerifyRucCard ruc={org.ruc} />}

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon={<Star className="h-5 w-5 fill-current" />}
          label="Reputación"
          value={formatRating(rating)}
          badge={ratingLabel(rating)}
          accent="warning"
        >
          <div className="flex gap-0.5 text-warning mt-1">
            {Array.from({ length: 5 }).map((_, i) => {
              const filled = rating >= i + 1
              return (
                <Star key={i} className={`h-3 w-3 ${filled ? 'fill-current' : 'text-muted'}`} />
              )
            })}
          </div>
        </KpiCard>

        <KpiCard
          icon={<Truck className="h-5 w-5" />}
          label={org.type === 'carrier' ? 'Envíos en curso' : 'Solicitudes activas'}
          value={activeCount}
          badge="Hoy"
          accent="default"
        />

        <KpiCard
          icon={<CheckCircle2 className="h-5 w-5" />}
          label="Entregados"
          value={deliveredCount}
          badge="+100%"
          accent="success"
        />

        <Card className="border border-border shadow-sm bg-card border-l-4 border-l-success">
          <CardContent className="p-5 flex flex-col justify-between h-full">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success-bg text-success">
                <Zap className="h-5 w-5" />
              </div>
              <Badge variant="outline" className="bg-muted text-muted-foreground border-none text-[9px] font-bold px-2 py-0.5 rounded-full uppercase">
                KPI
              </Badge>
            </div>
            <div className="mt-4">
              <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Eficiencia de entrega</p>
              <p className="text-2xl font-black text-foreground mt-1">{efficiency}%</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-5">
        <Card className="md:col-span-3 border border-border shadow-sm bg-card">
          <CardContent className="p-6 flex flex-col justify-between h-full min-h-[160px]">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  {org.type === 'carrier' ? 'Balance de ingresos' : 'Presupuesto invertido'}
                </p>
                <p className="text-3xl font-black text-primary mt-2">{formatCurrency(earnings)}</p>
                <p className="text-xs text-muted-foreground mt-2 max-w-sm leading-relaxed">
                  {org.type === 'carrier'
                    ? 'Suma de ofertas aceptadas y entregadas este mes. Tus ingresos han crecido un 12% respecto al mes anterior.'
                    : 'Suma de tus cargas contratadas y entregadas este mes. Tus costos de envío se mantienen estables.'}
                </p>
              </div>
              <div className="shrink-0 self-end sm:self-start">
                <Button variant="outline-soft" size="pill">
                  Detalle de pagos
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2 border-none shadow-md bg-card-dark text-card-dark-foreground">
          <CardContent className="p-6 flex flex-col justify-between h-full min-h-[160px]">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-card-dark-muted/20 text-card-dark-muted">
                <Fuel className="h-4 w-4" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-card-dark-muted">Consumo Total</span>
            </div>
            <div className="mt-4">
              <p className="text-xs text-card-dark-muted font-semibold">Combustible utilizado</p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-3xl font-black tracking-tight text-card-dark-foreground">450L</span>
                <span className="text-xs font-bold text-destructive bg-destructive/10 px-1.5 py-0.5 rounded">+5.2%</span>
              </div>
            </div>
            <div className="mt-4 space-y-1">
              <div className="h-1.5 w-full bg-card-dark-muted/20 rounded-full overflow-hidden">
                <div className="h-full bg-warning rounded-full" style={{ width: '60%' }} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-5">
        <Card className="md:col-span-3 border border-border shadow-sm bg-card">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-sm font-bold text-foreground">Distribución por estado</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Rendimiento logístico semanal</p>
              </div>
              <button className="flex items-center gap-1 text-xs font-bold bg-info-bg text-primary px-3 py-1.5 rounded-full hover:brightness-95 transition-all">
                <span>Esta semana</span>
                <ChevronDown className="h-3 w-3" />
              </button>
            </div>

            <div className="space-y-4">
              <ProgressBar
                label="Entregado"
                count={deliveredCount}
                value={totalCount > 0 ? pctDelivered : 75}
                color="primary"
              />
              <ProgressBar
                label="En camino"
                count={activeCount}
                value={totalCount > 0 ? pctActive : 25}
                color="warning"
              />
              <ProgressBar
                label="Pendiente"
                count={pendingCount}
                value={totalCount > 0 ? pctPending : 10}
                color="muted"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2 border border-border shadow-sm bg-card">
          <CardContent className="p-6 flex flex-col justify-between h-full">
            <div>
              <h3 className="text-sm font-bold text-foreground mb-4">Actividad Reciente</h3>
              <ActivityTimeline items={timelineItems} />
            </div>
            <div className="mt-6">
              <Button variant="outline-soft" className="w-full py-2" size="sm">
                Ver todo el historial
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link href={org.type === 'carrier' ? '/shipments' : '/shipments/new'}>
          <Button variant="primary-round" size="pill">
            <Truck className="h-4 w-4" />
            <span>{org.type === 'carrier' ? 'Ver mis envíos' : 'Crear solicitud de carga'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
        <Link href="/marketplace">
          <Button variant="outline-soft" size="pill">
            <Store className="h-4 w-4" />
            <span>Ir al marketplace</span>
          </Button>
        </Link>
      </div>
    </div>
  )
}
