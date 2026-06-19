import { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { useFocusEffect } from 'expo-router'
import { formatRating, formatWeight } from '@logyx/shared/utils/format'
import { CARGO_TYPE_LABELS } from '@logyx/shared/utils/cities'
import { OFFER_SLA_HOURS, hoursSince, offerSlaBreached } from '@logyx/shared/utils/status'
import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { supabase } from '@/lib/supabase/client'
import { useOrg } from '@/lib/hooks/use-org'

interface RequestRow {
  id: string
  origin_address: string
  destination_address: string
  weight_kg: number
  cargo_type: string
  total_cost_estimate: number | null
  created_at: string
  status: ShipmentStatus
  organizations: { name: string } | null
  shipment_offers: { id: string }[]
}

interface CarrierOption {
  organization_id: string
  capacity_kg: number
  organizations: { name: string; rating: number } | null
}

const inputClass = 'w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm'

export default function OperatorScreen() {
  const { org, loading: orgLoading } = useOrg()
  const [requests, setRequests] = useState<RequestRow[] | null>(null)
  const [carriers, setCarriers] = useState<CarrierOption[]>([])
  const [target, setTarget] = useState<RequestRow | null>(null)

  const load = useCallback(async () => {
    const [{ data: reqs }, { data: cars }] = await Promise.all([
      supabase
        .from('shipment_requests')
        .select(
          'id, origin_address, destination_address, weight_kg, cargo_type, total_cost_estimate, created_at, status, organizations(name), shipment_offers(id)',
        )
        .eq('status', 'open')
        .order('created_at', { ascending: true })
        .limit(100),
      supabase
        .from('carriers')
        .select('organization_id, capacity_kg, organizations(name, rating)')
        .eq('active', true),
    ])
    setRequests((reqs as RequestRow[] | null) ?? [])
    setCarriers((cars as CarrierOption[] | null) ?? [])
  }, [])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  if (orgLoading || requests === null) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  if (org?.type !== 'operator') {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 p-8">
        <Text className="text-center text-sm text-gray-500">Sección disponible solo para operadores.</Text>
      </View>
    )
  }

  const breachedCount = requests.filter((r) =>
    offerSlaBreached(r.status, r.created_at, r.shipment_offers.length),
  ).length

  return (
    <View className="flex-1 bg-gray-50">
      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        contentContainerClassName="p-5 pb-12"
        ListHeaderComponent={
          <View className="mb-4">
            <Text className="text-2xl font-bold text-gray-900">Operaciones</Text>
            <Text className="mt-0.5 text-sm text-gray-500">
              Garantía: oferta en ≤{OFFER_SLA_HOURS} h.
            </Text>
            <View className="mt-3 flex-row gap-3">
              <View className="flex-1 rounded-xl border border-gray-200 bg-white p-3">
                <Text className="text-2xl font-bold text-gray-900">{requests.length}</Text>
                <Text className="text-xs text-gray-500">Abiertas</Text>
              </View>
              <View className="flex-1 rounded-xl border border-red-200 bg-red-50 p-3">
                <Text className="text-2xl font-bold text-red-600">{breachedCount}</Text>
                <Text className="text-xs text-red-700">En riesgo (&gt;{OFFER_SLA_HOURS}h)</Text>
              </View>
            </View>
          </View>
        }
        ListEmptyComponent={
          <View className="items-center rounded-xl border border-dashed border-gray-300 p-8">
            <Text className="text-center text-sm text-gray-400">No hay solicitudes abiertas.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const breach = offerSlaBreached(item.status, item.created_at, item.shipment_offers.length)
          const hrs = Math.floor(hoursSince(item.created_at))
          const cargoLabel =
            CARGO_TYPE_LABELS[item.cargo_type as keyof typeof CARGO_TYPE_LABELS] ?? item.cargo_type
          return (
            <View className={`mb-3 rounded-xl border bg-white p-4 ${breach ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}>
              <Text className="text-sm font-semibold text-gray-900">
                {item.origin_address} → {item.destination_address}
              </Text>
              <Text className="mt-1 text-xs text-gray-500">
                {item.organizations?.name ?? '—'} · {formatWeight(item.weight_kg)} · {cargoLabel} · hace {hrs} h
              </Text>
              <View className="mt-2 flex-row items-center justify-between">
                <Text className={`text-xs font-medium ${breach ? 'text-red-600' : 'text-gray-500'}`}>
                  {breach ? 'Sin ofertas · SLA vencido' : `${item.shipment_offers.length} oferta(s)`}
                </Text>
                <TouchableOpacity
                  className="rounded-lg bg-brand-600 px-3 py-1.5"
                  onPress={() => setTarget(item)}
                >
                  <Text className="text-xs font-semibold text-white">Asignar</Text>
                </TouchableOpacity>
              </View>
            </View>
          )
        }}
      />

      {target && (
        <AssignModal
          request={target}
          carriers={carriers}
          onClose={() => setTarget(null)}
          onDone={() => {
            setTarget(null)
            load()
          }}
        />
      )}
    </View>
  )
}

function AssignModal({
  request,
  carriers,
  onClose,
  onDone,
}: {
  request: RequestRow
  carriers: CarrierOption[]
  onClose: () => void
  onDone: () => void
}) {
  const [carrierId, setCarrierId] = useState('')
  const [priceText, setPriceText] = useState(
    request.total_cost_estimate != null ? String(request.total_cost_estimate) : '',
  )
  const [hoursText, setHoursText] = useState('24')
  const [loading, setLoading] = useState(false)

  async function handleAssign() {
    if (!carrierId) {
      Alert.alert('Selecciona un transportista')
      return
    }
    const price = Number(priceText)
    const hours = Number(hoursText)
    if (!price || price <= 0 || !hours || hours <= 0) {
      Alert.alert('Datos inválidos', 'Precio y horas deben ser mayores a 0.')
      return
    }
    setLoading(true)
    const { error } = await supabase.rpc('operator_assign', {
      request_uuid: request.id,
      carrier_uuid: carrierId,
      price,
      hours,
      notes_text: null,
    })
    setLoading(false)
    if (error) {
      Alert.alert('No se pudo asignar', error.message)
      return
    }
    Alert.alert('Asignado', 'Se creó el envío con su tracking.')
    onDone()
  }

  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView
        className="flex-1 justify-end bg-black/40"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View className="rounded-t-2xl bg-white p-5 pb-10">
          <Text className="text-base font-semibold text-gray-900">Asignación manual</Text>
          <Text className="mt-1 text-xs text-gray-500" numberOfLines={1}>
            {request.origin_address} → {request.destination_address}
          </Text>

          <Text className="mb-1 mt-4 text-sm font-medium text-gray-700">Transportista</Text>
          <View className="max-h-44 rounded-xl border border-gray-200">
            <FlatList
              data={carriers}
              keyExtractor={(c) => c.organization_id}
              ListEmptyComponent={
                <Text className="p-3 text-sm text-gray-400">No hay transportistas activos.</Text>
              }
              renderItem={({ item }) => {
                const selected = item.organization_id === carrierId
                return (
                  <TouchableOpacity
                    className={`border-b border-gray-100 px-3 py-2.5 ${selected ? 'bg-brand-50' : ''}`}
                    onPress={() => setCarrierId(item.organization_id)}
                  >
                    <Text className={`text-sm ${selected ? 'font-semibold text-brand-600' : 'text-gray-800'}`}>
                      {selected ? '✓ ' : ''}
                      {item.organizations?.name ?? 'Transportista'} · ⭐ {formatRating(item.organizations?.rating ?? 0)}
                      {item.capacity_kg > 0 ? ` · ${item.capacity_kg.toLocaleString('es-PE')} kg` : ''}
                    </Text>
                  </TouchableOpacity>
                )
              }}
            />
          </View>

          <View className="mt-4 flex-row gap-3">
            <View className="flex-1">
              <Text className="mb-1 text-sm font-medium text-gray-700">Precio (S/)</Text>
              <TextInput className={inputClass} keyboardType="numeric" value={priceText} onChangeText={setPriceText} />
            </View>
            <View className="flex-1">
              <Text className="mb-1 text-sm font-medium text-gray-700">Horas</Text>
              <TextInput className={inputClass} keyboardType="numeric" value={hoursText} onChangeText={setHoursText} />
            </View>
          </View>

          <TouchableOpacity className="mt-4 rounded-xl bg-brand-600 py-3" onPress={handleAssign} disabled={loading}>
            <Text className="text-center text-sm font-semibold text-white">
              {loading ? 'Asignando…' : 'Confirmar asignación'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity className="py-2" onPress={onClose}>
            <Text className="text-center text-sm text-gray-500">Cancelar</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}
