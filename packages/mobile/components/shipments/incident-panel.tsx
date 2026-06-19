import { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Alert, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { formatDateTime } from '@logyx/shared/utils/format'
import {
  INCIDENT_CATEGORIES,
  INCIDENT_CATEGORY_LABELS,
  INCIDENT_CATEGORY_ICONS,
  type IncidentCategory,
} from '@logyx/shared/utils/incidents'
import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { supabase } from '@/lib/supabase/client'

interface Incident {
  id: string
  reported_by_org_id: string
  category: string
  description: string
  status: string
  resolution: string | null
  created_at: string
}

interface Comment {
  id: string
  incident_id: string
  author_org_id: string
  body: string
  created_at: string
}

const RESOLVE_OPTIONS: { value: '' | ShipmentStatus; label: string }[] = [
  { value: '', label: 'Sin cambiar estado' },
  { value: 'in_transit', label: 'Reanudar' },
  { value: 'delivered', label: 'Entregado' },
  { value: 'cancelled', label: 'Cancelar' },
]

export function IncidentPanel({ shipmentId, selfOrgId }: { shipmentId: string; selfOrgId: string }) {
  const [incidents, setIncidents] = useState<Incident[] | null>(null)
  const [comments, setComments] = useState<Comment[]>([])
  const [showForm, setShowForm] = useState(false)
  const [category, setCategory] = useState<IncidentCategory>('damage')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const { data: incs } = await supabase
      .from('incidents')
      .select('id, reported_by_org_id, category, description, status, resolution, created_at')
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
      Alert.alert('Describe la incidencia')
      return
    }
    setBusy(true)
    const { error } = await supabase.rpc('report_incident', {
      shipment_uuid: shipmentId,
      category_value: category,
      description_value: description.trim(),
    })
    setBusy(false)
    if (error) {
      Alert.alert('No se pudo reportar', error.message)
      return
    }
    Alert.alert('Incidencia reportada', 'El envío quedó marcado con incidencia.')
    setDescription('')
    setShowForm(false)
    load()
  }

  const hasOpen = (incidents ?? []).some((i) => i.status === 'open')

  return (
    <View className="rounded-xl border border-gray-200 bg-white p-4">
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-semibold text-gray-900">
          ⚠️ Incidencias {incidents ? `(${incidents.length})` : ''}
        </Text>
        {!showForm && !hasOpen && (
          <TouchableOpacity className="rounded-lg border border-gray-300 px-3 py-1.5" onPress={() => setShowForm(true)}>
            <Text className="text-xs font-medium text-gray-700">Reportar</Text>
          </TouchableOpacity>
        )}
      </View>

      {showForm && (
        <View className="mt-3 gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
          <View className="flex-row flex-wrap gap-2">
            {INCIDENT_CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c}
                className={`rounded-full border px-3 py-1 ${category === c ? 'border-brand-600 bg-brand-50' : 'border-gray-300'}`}
                onPress={() => setCategory(c)}
              >
                <Text className={`text-xs ${category === c ? 'font-semibold text-brand-600' : 'text-gray-600'}`}>
                  {INCIDENT_CATEGORY_LABELS[c]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
            value={description}
            onChangeText={setDescription}
            placeholder="Describe qué ocurrió…"
            multiline
            maxLength={1000}
          />
          <View className="flex-row gap-2">
            <TouchableOpacity className="flex-1 rounded-lg bg-brand-600 py-2.5" disabled={busy} onPress={submitReport}>
              <Text className="text-center text-sm font-semibold text-white">{busy ? 'Reportando…' : 'Reportar'}</Text>
            </TouchableOpacity>
            <TouchableOpacity className="flex-1 rounded-lg border border-gray-300 py-2.5" onPress={() => setShowForm(false)}>
              <Text className="text-center text-sm text-gray-700">Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {incidents === null ? (
        <ActivityIndicator className="mt-3" color="#2563eb" />
      ) : incidents.length === 0 ? (
        !showForm && <Text className="mt-3 text-sm text-gray-400">Sin incidencias en este envío.</Text>
      ) : (
        <View className="mt-3 gap-3">
          {incidents.map((inc) => (
            <IncidentItem
              key={inc.id}
              incident={inc}
              comments={comments.filter((c) => c.incident_id === inc.id)}
              selfOrgId={selfOrgId}
              onChanged={load}
            />
          ))}
        </View>
      )}
    </View>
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
  onChanged: () => void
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
    const { error } = await supabase.from('incident_comments').insert({
      incident_id: incident.id,
      author_org_id: selfOrgId,
      body: comment.trim(),
    })
    setBusy(false)
    if (error) {
      Alert.alert('No se pudo comentar', error.message)
      return
    }
    setComment('')
    onChanged()
  }

  async function resolve() {
    if (!resolution.trim()) {
      Alert.alert('Describe la resolución')
      return
    }
    setBusy(true)
    const { error } = await supabase.rpc('resolve_incident', {
      incident_uuid: incident.id,
      resolution_value: resolution.trim(),
      shipment_next: nextStatus === '' ? null : nextStatus,
    })
    setBusy(false)
    if (error) {
      Alert.alert('No se pudo resolver', error.message)
      return
    }
    Alert.alert('Incidencia resuelta')
    setShowResolve(false)
    onChanged()
  }

  return (
    <View className={`rounded-lg border p-3 ${open ? 'border-red-200 bg-red-50' : 'border-gray-200'}`}>
      <View className="flex-row items-start justify-between">
        <Text className="flex-1 pr-2 text-sm font-medium text-gray-900">
          {INCIDENT_CATEGORY_ICONS[incident.category] ?? '⚠️'}{' '}
          {INCIDENT_CATEGORY_LABELS[incident.category as IncidentCategory] ?? incident.category}
        </Text>
        <View className={`rounded-full px-2 py-0.5 ${open ? 'bg-red-500' : 'bg-emerald-500'}`}>
          <Text className="text-[10px] font-bold text-white">{open ? 'Abierta' : 'Resuelta'}</Text>
        </View>
      </View>
      <Text className="mt-0.5 text-[10px] text-gray-500">
        {incident.reported_by_org_id === selfOrgId ? 'Reportada por ti' : 'Reportada por la contraparte'} ·{' '}
        {formatDateTime(incident.created_at)}
      </Text>
      <Text className="mt-1 text-sm text-gray-800">{incident.description}</Text>

      {incident.resolution && (
        <View className="mt-2 rounded-md bg-emerald-50 p-2">
          <Text className="text-sm text-emerald-900">
            <Text className="font-medium">Resolución: </Text>
            {incident.resolution}
          </Text>
        </View>
      )}

      {comments.length > 0 && (
        <View className="mt-2 gap-1 border-l-2 border-gray-200 pl-2">
          {comments.map((c) => (
            <Text key={c.id} className="text-sm text-gray-600">
              <Text className="font-medium text-gray-900">{c.author_org_id === selfOrgId ? 'Tú' : 'Contraparte'}: </Text>
              {c.body}
            </Text>
          ))}
        </View>
      )}

      {open && (
        <View className="mt-2 gap-2">
          <View className="flex-row gap-2">
            <TextInput
              className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
              value={comment}
              onChangeText={setComment}
              placeholder="Comentar…"
              maxLength={500}
            />
            <TouchableOpacity className="rounded-lg border border-gray-300 px-3 py-2" disabled={busy} onPress={sendComment}>
              <Text className="text-sm text-gray-700">Enviar</Text>
            </TouchableOpacity>
          </View>

          {!showResolve ? (
            <TouchableOpacity className="rounded-lg bg-brand-600 py-2.5" onPress={() => setShowResolve(true)}>
              <Text className="text-center text-sm font-semibold text-white">Resolver incidencia</Text>
            </TouchableOpacity>
          ) : (
            <View className="gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
              <TextInput
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                value={resolution}
                onChangeText={setResolution}
                placeholder="Cómo se resolvió…"
                multiline
                maxLength={1000}
              />
              <View className="flex-row flex-wrap gap-2">
                {RESOLVE_OPTIONS.map((o) => (
                  <TouchableOpacity
                    key={o.value}
                    className={`rounded-full border px-3 py-1 ${nextStatus === o.value ? 'border-brand-600 bg-brand-50' : 'border-gray-300'}`}
                    onPress={() => setNextStatus(o.value)}
                  >
                    <Text className={`text-xs ${nextStatus === o.value ? 'font-semibold text-brand-600' : 'text-gray-600'}`}>
                      {o.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View className="flex-row gap-2">
                <TouchableOpacity className="flex-1 rounded-lg bg-brand-600 py-2.5" disabled={busy} onPress={resolve}>
                  <Text className="text-center text-sm font-semibold text-white">{busy ? 'Resolviendo…' : 'Confirmar'}</Text>
                </TouchableOpacity>
                <TouchableOpacity className="flex-1 rounded-lg border border-gray-300 py-2.5" onPress={() => setShowResolve(false)}>
                  <Text className="text-center text-sm text-gray-700">Cancelar</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  )
}
