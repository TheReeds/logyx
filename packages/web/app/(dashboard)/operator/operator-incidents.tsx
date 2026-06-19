'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { formatDateTime } from '@logyx/shared/utils/format'
import { INCIDENT_CATEGORY_LABELS, INCIDENT_CATEGORY_ICONS, type IncidentCategory } from '@logyx/shared/utils/incidents'
import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'

export interface OpenIncident {
  id: string
  category: string
  description: string
  created_at: string
  request_id: string | null
  route: string
}

const RESOLVE_OPTIONS: { value: '' | ShipmentStatus; label: string }[] = [
  { value: '', label: 'Sin cambiar el estado del envío' },
  { value: 'in_transit', label: 'Reanudar (en tránsito)' },
  { value: 'delivered', label: 'Marcar entregado' },
  { value: 'cancelled', label: 'Cancelar envío' },
]

export function OperatorIncidents({ incidents }: { incidents: OpenIncident[] }) {
  if (incidents.length === 0) {
    return (
      <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
        No hay incidencias abiertas.
      </p>
    )
  }
  return (
    <div className="space-y-3">
      {incidents.map((inc) => (
        <Row key={inc.id} incident={inc} />
      ))}
    </div>
  )
}

function Row({ incident }: { incident: OpenIncident }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [resolution, setResolution] = useState('')
  const [nextStatus, setNextStatus] = useState<'' | ShipmentStatus>('')
  const [busy, setBusy] = useState(false)

  async function resolve() {
    if (!resolution.trim()) {
      toast.error('Describe la resolución')
      return
    }
    setBusy(true)
    const supabase = createClient()
    const { error } = await supabase.rpc('resolve_incident', {
      incident_uuid: incident.id,
      resolution_value: resolution.trim(),
      shipment_next: nextStatus === '' ? null : nextStatus,
    })
    setBusy(false)
    if (error) {
      toast.error('No se pudo resolver', { description: error.message })
      return
    }
    toast.success('Incidencia resuelta')
    router.refresh()
  }

  return (
    <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-foreground">
            {INCIDENT_CATEGORY_ICONS[incident.category] ?? '⚠️'}{' '}
            {INCIDENT_CATEGORY_LABELS[incident.category as IncidentCategory] ?? incident.category}
          </p>
          {incident.request_id ? (
            <Link href={`/shipments/${incident.request_id}`} className="text-xs text-muted-foreground hover:underline">
              {incident.route}
            </Link>
          ) : (
            <span className="text-xs text-muted-foreground">{incident.route}</span>
          )}
          <p className="text-[10px] text-muted-foreground">{formatDateTime(incident.created_at)}</p>
        </div>
        {!open && (
          <Button size="sm" onClick={() => setOpen(true)}>
            Resolver
          </Button>
        )}
      </div>

      <p className="mt-2 text-sm text-foreground">{incident.description}</p>

      {open && (
        <div className="mt-3 space-y-2 rounded-lg border bg-background p-3">
          <Textarea
            value={resolution}
            onChange={(e) => setResolution(e.target.value)}
            placeholder="Resolución del operador…"
            maxLength={1000}
            rows={2}
          />
          <select
            value={nextStatus}
            onChange={(e) => setNextStatus(e.target.value as '' | ShipmentStatus)}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
          >
            {RESOLVE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <Button size="sm" onClick={resolve} disabled={busy}>
              {busy ? 'Resolviendo…' : 'Confirmar'}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
