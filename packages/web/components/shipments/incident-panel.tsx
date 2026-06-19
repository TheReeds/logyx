'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { formatDateTime } from '@logyx/shared/utils/format'
import {
  INCIDENT_CATEGORIES,
  INCIDENT_CATEGORY_LABELS,
  INCIDENT_CATEGORY_ICONS,
  type IncidentCategory,
} from '@logyx/shared/utils/incidents'
import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { AlertTriangle } from 'lucide-react'

interface Incident {
  id: string
  reported_by_org_id: string
  category: string
  description: string
  status: string
  resolution: string | null
  created_at: string
  resolved_at: string | null
}

interface Comment {
  id: string
  incident_id: string
  author_org_id: string
  body: string
  created_at: string
}

const RESOLVE_OPTIONS: { value: '' | ShipmentStatus; label: string }[] = [
  { value: '', label: 'Sin cambiar el estado del envío' },
  { value: 'in_transit', label: 'Reanudar (en tránsito)' },
  { value: 'delivered', label: 'Marcar entregado' },
  { value: 'cancelled', label: 'Cancelar envío' },
]

export function IncidentPanel({
  shipmentId,
  selfOrgId,
  canReport,
}: {
  shipmentId: string
  selfOrgId: string
  canReport: boolean
}) {
  const router = useRouter()
  const [incidents, setIncidents] = useState<Incident[] | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [showForm, setShowForm] = useState(false)
  const [category, setCategory] = useState<IncidentCategory>('damage')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const supabase = createClient()
    const { data: incs } = await supabase
      .from('incidents')
      .select('id, reported_by_org_id, category, description, status, resolution, created_at, resolved_at')
      .eq('shipment_id', shipmentId)
      .order('created_at', { ascending: false })
    const list = (incs as Incident[] | null) ?? []
    setIncidents(list)
    if (list.length > 0) {
      const { data: cms } = await supabase
        .from('incident_comments')
        .select('id, incident_id, author_org_id, body, created_at')
        .in('incident_id', list.map((i) => i.id))
        .order('created_at', { ascending: true })
      setComments((cms as Comment[] | null) ?? [])
    } else {
      setComments([])
    }
  }, [shipmentId])

  useEffect(() => {
    load()
    const supabase = createClient()
    const channel = supabase
      .channel(`incidents-${shipmentId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'incidents', filter: `shipment_id=eq.${shipmentId}` }, () => load())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'incident_comments' }, () => load())
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [shipmentId, load])

  async function submitReport() {
    if (!description.trim()) {
      toast.error('Describe la incidencia')
      return
    }
    setBusy(true)
    const supabase = createClient()
    const { error } = await supabase.rpc('report_incident', {
      shipment_uuid: shipmentId,
      category_value: category,
      description_value: description.trim(),
    })
    setBusy(false)
    if (error) {
      toast.error('No se pudo reportar', { description: error.message })
      return
    }
    toast.success('Incidencia reportada', { description: 'El envío quedó marcado con incidencia.' })
    setDescription('')
    setShowForm(false)
    await load()
    router.refresh()
  }

  const hasOpen = (incidents ?? []).some((i) => i.status === 'open')

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-sm">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          Incidencias {incidents ? `(${incidents.length})` : ''}
        </CardTitle>
        {canReport && !showForm && !hasOpen && (
          <Button size="sm" variant="outline" onClick={() => setShowForm(true)}>
            Reportar incidencia
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {showForm && (
          <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
            <div className="space-y-2">
              <Label htmlFor="incident-category">Tipo</Label>
              <select
                id="incident-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as IncidentCategory)}
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
              >
                {INCIDENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {INCIDENT_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="incident-desc">Descripción</Label>
              <Textarea
                id="incident-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={1000}
                placeholder="Describe qué ocurrió…"
                rows={3}
              />
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={submitReport} disabled={busy}>
                {busy ? 'Reportando…' : 'Reportar'}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        )}

        {incidents === null ? (
          <p className="text-sm text-muted-foreground">Cargando…</p>
        ) : incidents.length === 0 ? (
          !showForm && (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              Sin incidencias en este envío.
            </p>
          )
        ) : (
          incidents.map((inc) => (
            <IncidentItem
              key={inc.id}
              incident={inc}
              comments={comments.filter((c) => c.incident_id === inc.id)}
              selfOrgId={selfOrgId}
              onChanged={async () => {
                await load()
                router.refresh()
              }}
            />
          ))
        )}
      </CardContent>
    </Card>
  )
}

function IncidentItem({
  incident,
  comments,
  selfOrgId,
  onChanged,
}: {
  incident: Incident
  comments: Comment[]
  selfOrgId: string
  onChanged: () => Promise<void>
}) {
  const [comment, setComment] = useState('')
  const [resolution, setResolution] = useState('')
  const [nextStatus, setNextStatus] = useState<'' | ShipmentStatus>('')
  const [showResolve, setShowResolve] = useState(false)
  const [busy, setBusy] = useState(false)
  const open = incident.status === 'open'

  async function sendComment() {
    if (!comment.trim()) return
    setBusy(true)
    const supabase = createClient()
    const { error } = await supabase.from('incident_comments').insert({
      incident_id: incident.id,
      author_org_id: selfOrgId,
      body: comment.trim(),
    })
    setBusy(false)
    if (error) {
      toast.error('No se pudo comentar', { description: error.message })
      return
    }
    setComment('')
    await onChanged()
  }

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
    setShowResolve(false)
    await onChanged()
  }

  return (
    <div className="rounded-lg border p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-foreground">
            {INCIDENT_CATEGORY_ICONS[incident.category] ?? '⚠️'}{' '}
            {INCIDENT_CATEGORY_LABELS[incident.category as IncidentCategory] ?? incident.category}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {incident.reported_by_org_id === selfOrgId ? 'Reportada por ti' : 'Reportada por la contraparte'} ·{' '}
            {formatDateTime(incident.created_at)}
          </p>
        </div>
        <Badge variant={open ? 'destructive' : 'success'}>{open ? 'Abierta' : 'Resuelta'}</Badge>
      </div>

      <p className="mt-2 text-sm text-foreground">{incident.description}</p>

      {incident.resolution && (
        <div className="mt-2 rounded-md bg-emerald-50 p-2 text-sm text-emerald-900">
          <span className="font-medium">Resolución:</span> {incident.resolution}
        </div>
      )}

      {comments.length > 0 && (
        <div className="mt-3 space-y-2 border-l-2 pl-3">
          {comments.map((c) => (
            <div key={c.id} className="text-sm">
              <span className="font-medium text-foreground">
                {c.author_org_id === selfOrgId ? 'Tú' : 'Contraparte'}:
              </span>{' '}
              <span className="text-muted-foreground">{c.body}</span>
              <span className="ml-1 text-[10px] text-muted-foreground">{formatDateTime(c.created_at)}</span>
            </div>
          ))}
        </div>
      )}

      {open && (
        <div className="mt-3 space-y-3">
          <div className="flex gap-2">
            <Input
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Añade un comentario…"
              maxLength={500}
            />
            <Button size="sm" variant="outline" onClick={sendComment} disabled={busy || !comment.trim()}>
              Comentar
            </Button>
          </div>

          {!showResolve ? (
            <Button size="sm" onClick={() => setShowResolve(true)}>
              Resolver incidencia
            </Button>
          ) : (
            <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
              <Textarea
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                placeholder="Describe cómo se resolvió…"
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
                  {busy ? 'Resolviendo…' : 'Confirmar resolución'}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowResolve(false)}>
                  Cancelar
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
