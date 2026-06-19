import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { formatCurrency, formatDate, formatWeight } from '@logyx/shared/utils/format'
import { getUserOrg } from '@/lib/auth/org'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { StatusBadge } from '@/lib/status'
import { ArrowRight, Plus, Calendar, Weight, DollarSign, Layers, Navigation } from 'lucide-react'

export const metadata: Metadata = { title: 'Envíos' }

export default async function ShipmentsPage() {
  const { supabase, user, org } = await getUserOrg()
  if (!user || !org) redirect('/login')

  if (org.type === 'carrier') {
    const { data: shipments } = await supabase
      .from('shipments')
      .select('id, request_id, status, tracking_code, shipment_requests(origin_address, destination_address, weight_kg, required_date, requester_org_id, organizations!shipment_requests_requester_org_id_fkey(name))')
      .order('id', { ascending: false })

    return (
      <div className="p-8 space-y-6 w-full">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black tracking-tight text-foreground">Mis envíos asignados</h1>
            <p className="text-sm text-muted-foreground mt-1">Gestiona y haz seguimiento a los servicios de transporte que tienes a tu cargo.</p>
          </div>
          <Link href="/marketplace">
            <Button variant="primary-round" size="pill" className="text-xs font-bold">
              Explorar Marketplace
            </Button>
          </Link>
        </div>

        {!shipments?.length ? (
          <Card className="border border-border shadow-sm bg-card">
            <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-50 text-muted-foreground">
                <Navigation className="h-6 w-6 text-muted-foreground" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground">Sin envíos asignados</p>
                <p className="text-xs text-muted-foreground max-w-sm">
                  Aún no tienes ningún envío asignado en tu historial. Revisa el Marketplace para ofertar por cargas abiertas y ganar viajes.
                </p>
              </div>
              <Link href="/marketplace">
                <Button variant="outline-soft" size="sm" className="font-bold">Ir al Marketplace</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <Card className="border border-border shadow-sm bg-card overflow-hidden">
            <Table>
              <TableHeader className="bg-slate-50/50">
                <TableRow className="hover:bg-transparent border-b border-border">
                  <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-500 py-3.5 pl-6">Tracking</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-500 py-3.5">Cliente</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-500 py-3.5">Ruta de servicio</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-500 py-3.5">Carga y fecha</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-500 py-3.5 pr-6">Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shipments.map((s: any) => {
                  const reqOrg = s.shipment_requests?.organizations
                  return (
                    <TableRow key={s.id} className="hover:bg-slate-50/40 transition-colors border-b border-border last:border-0">
                      <TableCell className="pl-6 py-4">
                        <Link href={`/shipments/${s.request_id}`} className="inline-flex">
                          <Badge variant="neutral" className="font-mono text-xs font-bold py-0.5 px-2 bg-slate-100 text-slate-700 hover:text-primary transition-colors">
                            {s.tracking_code}
                          </Badge>
                        </Link>
                      </TableCell>
                      <TableCell className="py-4">
                        {reqOrg?.name ? (
                          <Link href={`/org/${s.shipment_requests.requester_org_id}`} className="text-xs font-bold text-foreground hover:text-primary transition-colors">
                            {reqOrg.name}
                          </Link>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="flex items-center text-sm font-bold text-foreground">
                          <span>{s.shipment_requests.origin_address}</span>
                          <ArrowRight className="h-3.5 w-3.5 mx-2 text-slate-400 shrink-0" />
                          <span>{s.shipment_requests.destination_address}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        <div className="flex items-center gap-3 text-xs text-muted-foreground font-semibold">
                          <span className="flex items-center gap-1"><Weight className="h-3 w-3 text-slate-400" />{formatWeight(s.shipment_requests.weight_kg)}</span>
                          <span className="flex items-center gap-1"><Calendar className="h-3 w-3 text-slate-400" />{formatDate(s.shipment_requests.required_date)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-4 pr-6">
                        <StatusBadge status={s.status} />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </Card>
        )}
      </div>
    )
  }

  const { data: requests } = await supabase
    .from('shipment_requests')
    .select('id, origin_address, destination_address, weight_kg, required_date, status, total_cost_estimate, shipment_offers(count)')
    .order('created_at', { ascending: false })

  return (
    <div className="p-8 space-y-6 w-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-foreground">Mis solicitudes de carga</h1>
          <p className="text-sm text-muted-foreground mt-1">Administra tus cargas, monitorea ofertas y haz seguimiento en tiempo real.</p>
        </div>
        <Link href="/shipments/new">
          <Button variant="primary-round" size="pill" className="text-xs font-bold flex items-center gap-1">
            <Plus className="h-4 w-4" />
            Nueva solicitud
          </Button>
        </Link>
      </div>

      {!requests?.length ? (
        <Card className="border border-border shadow-sm bg-card">
          <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-50 text-muted-foreground">
              <Layers className="h-6 w-6 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-foreground">Aún no tienes solicitudes</p>
              <p className="text-xs text-muted-foreground max-w-sm">
                Crea tu primera solicitud especificando el origen, destino y peso. Los transportistas calificados te enviarán ofertas competitivas.
              </p>
            </div>
            <Link href="/shipments/new">
              <Button variant="outline-soft" size="sm" className="font-bold flex items-center gap-1">
                <Plus className="h-3.5 w-3.5" />
                Nueva solicitud
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="border border-border shadow-sm bg-card overflow-hidden">
          <Table>
            <TableHeader className="bg-slate-50/50">
              <TableRow className="hover:bg-transparent border-b border-border">
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-500 py-3.5 pl-6">Ruta de carga</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-500 py-3.5">Carga y fecha</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-500 py-3.5">Presupuesto</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-500 py-3.5">Ofertas</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-wider text-slate-500 py-3.5 pr-6">Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((r) => {
                const offerCount = r.shipment_offers[0]?.count ?? 0
                return (
                  <TableRow key={r.id} className="hover:bg-slate-50/40 transition-colors border-b border-border last:border-0">
                    <TableCell className="pl-6 py-4">
                      <Link href={`/shipments/${r.id}`} className="flex items-center text-sm font-bold text-foreground hover:text-primary hover:underline transition-colors">
                        <span>{r.origin_address}</span>
                        <ArrowRight className="h-3.5 w-3.5 mx-2 text-slate-400 shrink-0" />
                        <span>{r.destination_address}</span>
                      </Link>
                    </TableCell>
                    <TableCell className="py-4">
                      <div className="flex items-center gap-3 text-xs text-muted-foreground font-semibold">
                        <span className="flex items-center gap-1"><Weight className="h-3 w-3 text-slate-400" />{formatWeight(r.weight_kg)}</span>
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3 text-slate-400" />{formatDate(r.required_date)}</span>
                      </div>
                    </TableCell>
                    <TableCell className="py-4">
                      <div className="flex items-center gap-0.5 text-sm font-bold text-slate-700">
                        {r.total_cost_estimate != null ? formatCurrency(r.total_cost_estimate) : '—'}
                      </div>
                    </TableCell>
                    <TableCell className="py-4">
                      <Badge variant={offerCount > 0 ? 'success' : 'neutral'} className="text-[10px] font-black px-2.5 py-0.5">
                        {offerCount} {offerCount === 1 ? 'oferta' : 'ofertas'}
                      </Badge>
                    </TableCell>
                    <TableCell className="py-4 pr-6">
                      <StatusBadge status={r.status} />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  )
}
