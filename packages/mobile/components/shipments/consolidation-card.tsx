import { useCallback, useEffect, useState } from 'react'
import { Alert, Text, TouchableOpacity, View } from 'react-native'
import { formatCurrency } from '@logyx/shared/utils/format'
import { supabase } from '@/lib/supabase/client'

interface Group {
  id: string
  status: string
  member_request_ids: string[]
  accepted_by: string[]
  savings_per_member: Record<string, { share: number; savings: number; individual: number }> | null
}

export function ConsolidationCard({ requestId, selfOrgId }: { requestId: string; selfOrgId: string }) {
  const [group, setGroup] = useState<Group | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('consolidation_groups')
      .select('id, status, member_request_ids, accepted_by, savings_per_member')
      .in('status', ['proposed', 'accepted'])
      .or(`lead_request_id.eq.${requestId},member_request_ids.cs.{${requestId}}`)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    setGroup((data as Group | null) ?? null)
  }, [requestId])

  useEffect(() => {
    load()
  }, [load])

  if (!group) return null

  const mine = group.savings_per_member?.[requestId]
  const accepted = group.accepted_by.includes(selfOrgId)

  async function respond(accept: boolean) {
    setBusy(true)
    const { error } = await supabase.rpc('respond_consolidation', { group_id: group!.id, accept })
    setBusy(false)
    if (error) {
      Alert.alert('No se pudo responder', error.message)
      return
    }
    Alert.alert(accept ? 'Aceptaste la consolidación' : 'Rechazaste la consolidación')
    load()
  }

  return (
    <View className="rounded-xl border border-brand-300 bg-brand-50 p-4">
      <Text className="text-sm font-semibold text-gray-900">🧩 Propuesta de consolidación</Text>
      <Text className="mt-1 text-xs text-gray-600">
        Comparte camión con otras {group.member_request_ids.length - 1} carga(s) y reduce tu costo.
      </Text>

      {mine && (
        <View className="mt-3 rounded-lg border border-gray-200 bg-white p-3">
          <View className="flex-row justify-between">
            <Text className="text-sm text-gray-500">Tu costo individual</Text>
            <Text className="text-sm text-gray-400 line-through">{formatCurrency(mine.individual)}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-sm text-gray-500">Tu cuota consolidada</Text>
            <Text className="text-sm font-semibold text-gray-900">{formatCurrency(mine.share)}</Text>
          </View>
          <View className="mt-1 flex-row justify-between border-t border-gray-100 pt-1">
            <Text className="text-sm font-medium text-gray-900">Ahorro</Text>
            <Text className="text-sm font-bold text-emerald-600">−{formatCurrency(mine.savings)}</Text>
          </View>
        </View>
      )}

      {group.status === 'accepted' ? (
        <Text className="mt-3 text-sm text-emerald-700">
          ✓ Todos aceptaron. El operador asignará un transportista al grupo.
        </Text>
      ) : accepted ? (
        <Text className="mt-3 text-sm text-gray-500">✓ Aceptaste. Esperando a los demás miembros…</Text>
      ) : (
        <View className="mt-3 flex-row gap-2">
          <TouchableOpacity className="flex-1 rounded-xl bg-brand-600 py-2.5" disabled={busy} onPress={() => respond(true)}>
            <Text className="text-center text-sm font-semibold text-white">{busy ? 'Procesando…' : 'Aceptar'}</Text>
          </TouchableOpacity>
          <TouchableOpacity className="flex-1 rounded-xl border border-gray-300 py-2.5" disabled={busy} onPress={() => respond(false)}>
            <Text className="text-center text-sm text-gray-700">Rechazar</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  )
}
