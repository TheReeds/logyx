import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { formatCurrency, formatDate, formatWeight } from '@logyx/shared/utils/format'
import { getUserOrg } from '@/lib/auth/org'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { SHIPMENT_STATUS_STYLES, SHIPMENT_STATUS_LABELS } from '@/lib/status'

export const metadata: Metadata = { title: 'Envíos' }

function StatusBadge({ status }: { status: string }) {
  const style = SHIPMENT_STATUS_STYLES[status as keyof typeof SHIPMENT_STATUS_STYLES] ?? 'bg-gray-100 text-gray-500'
  const label = SHIPMENT_STATUS_LABELS[status as keyof typeof SHIPMENT_STATUS_LABELS] ?? status
  const variant = status === 'open' ? 'info' : status === 'delivered' ? 'success' : status === 'cancelled' || status === 'issue' ? 'destructive' : 'warning'
  return <Badge variant={variant}>{label}</Badge>
}

export default async function ShipmentsPage() {
  const { supabase, user, org } = await getUserOrg()
  if (!user || !org) redirect('/login')

  if (org.type === 'carrier') {
    const { data: shipments } = await supabase
      .from('shipments')
      .select('id, request_id, status, tracking_code, shipment_requests(origin_address, destination_address, weight_kg, required_date)')
      .order('id', { ascending: false })

    return (
      <div className="p-6">
        <h1 className="mb-6 text-2xl font-bold text-foreground">Mis envíos asignados</h1>
        {!shipments?.length ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-12">
              <p className="text-sm text-muted-foreground">
                Aún no tienes envíos asignados. Revisa el Marketplace para ofertar por cargas abiertas.
              </p>
              <Link href="/marketplace">
                <Button variant="outline" size="sm">Ir al Marketplace</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tracking</TableHead>
                  <TableHead>Ruta</TableHead>
                  <TableHead>Carga</TableHead>
                  <TableHead>Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shipments.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <Link href={`/shipments/${s.request_id}`} className="font-mono text-sm font-semibold text-primary hover:underline">
                        {s.tracking_code}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm">{s.shipment_requests.origin_address} → {s.shipment_requests.destination_address}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatWeight(s.shipment_requests.weight_kg)} · {formatDate(s.shipment_requests.required_date)}
                    </TableCell>
                    <TableCell><StatusBadge status={s.status} /></TableCell>
                  </TableRow>
                ))}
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
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Mis solicitudes de carga</h1>
          <p className="text-sm text-muted-foreground">Gestiona tus solicitudes de transporte</p>
        </div>
        <Link href="/shipments/new">
          <Button>+ Nueva solicitud</Button>
        </Link>
      </div>

      {!requests?.length ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12">
            <p className="text-sm text-muted-foreground">
              Aún no tienes solicitudes. Crea la primera para recibir ofertas de transportistas.
            </p>
            <Link href="/shipments/new">
              <Button size="sm">+ Nueva solicitud</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ruta</TableHead>
                <TableHead>Carga</TableHead>
                <TableHead>Presupuesto</TableHead>
                <TableHead>Ofertas</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.map((r) => {
                const offerCount = r.shipment_offers[0]?.count ?? 0
                return (
                  <TableRow key={r.id}>
                    <TableCell>
                      <Link href={`/shipments/${r.id}`} className="text-sm font-medium text-foreground hover:text-primary hover:underline">
                        {r.origin_address} → {r.destination_address}
                      </Link>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatWeight(r.weight_kg)} · {formatDate(r.required_date)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {r.total_cost_estimate != null ? formatCurrency(r.total_cost_estimate) : '—'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={offerCount > 0 ? 'success' : 'neutral'}>
                        {offerCount} oferta{offerCount === 1 ? '' : 's'}
                      </Badge>
                    </TableCell>
                    <TableCell><StatusBadge status={r.status} /></TableCell>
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
