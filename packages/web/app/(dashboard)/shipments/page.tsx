import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { formatCurrency, formatDate, formatWeight } from '@logyx/shared/utils/format'
import { getUserOrg } from '@/lib/auth/org'
import { StatusBadge } from '@/lib/status'

export const metadata: Metadata = { title: 'Envíos' }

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
        <h1 className="mb-6 text-2xl font-bold text-gray-900">Mis envíos asignados</h1>
        {!shipments?.length ? (
          <p className="max-w-3xl rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-400">
            Aún no tienes envíos asignados. Revisa el Marketplace para ofertar por cargas abiertas.
          </p>
        ) : (
          <ul className="max-w-3xl space-y-3">
            {shipments.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/shipments/${s.request_id}`}
                  className="block rounded-xl border border-gray-200 bg-white p-4 transition-colors hover:border-brand-300"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-semibold text-brand-600">{s.tracking_code}</span>
                    <StatusBadge status={s.status} />
                  </div>
                  <p className="mt-2 text-sm text-gray-900">
                    {s.shipment_requests.origin_address} → {s.shipment_requests.destination_address}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    {formatWeight(s.shipment_requests.weight_kg)} · requerido {formatDate(s.shipment_requests.required_date)}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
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
        <h1 className="text-2xl font-bold text-gray-900">Mis solicitudes de carga</h1>
        <Link
          href="/shipments/new"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          + Nueva solicitud
        </Link>
      </div>

      {!requests?.length ? (
        <p className="max-w-3xl rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-400">
          Aún no tienes solicitudes. Crea la primera para recibir ofertas de transportistas.
        </p>
      ) : (
        <ul className="max-w-3xl space-y-3">
          {requests.map((r) => {
            const offerCount = r.shipment_offers[0]?.count ?? 0
            return (
              <li key={r.id}>
                <Link
                  href={`/shipments/${r.id}`}
                  className="block rounded-xl border border-gray-200 bg-white p-4 transition-colors hover:border-brand-300"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-gray-900">
                      {r.origin_address} → {r.destination_address}
                    </p>
                    <StatusBadge status={r.status} />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-gray-500">
                    <span>
                      {formatWeight(r.weight_kg)} · requerido {formatDate(r.required_date)}
                      {r.total_cost_estimate != null && <> · estimado {formatCurrency(r.total_cost_estimate)}</>}
                    </span>
                    <span className={offerCount > 0 ? 'font-medium text-brand-600' : ''}>
                      {offerCount} oferta{offerCount === 1 ? '' : 's'}
                    </span>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
