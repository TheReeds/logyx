import { useCallback, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { formatCurrency, formatDate, formatWeight } from '@logyx/shared/utils/format'
import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { supabase } from '@/lib/supabase/client'
import { useOrg } from '@/lib/hooks/use-org'
import { StatusBadge } from '@/components/status-badge'

interface RequestRow {
  id: string
  origin_address: string
  destination_address: string
  weight_kg: number
  required_date: string
  status: ShipmentStatus
  total_cost_estimate: number | null
  shipment_offers: Array<{ count: number }>
}

interface ShipmentRow {
  id: string
  request_id: string
  status: ShipmentStatus
  tracking_code: string
  shipment_requests: {
    origin_address: string
    destination_address: string
    weight_kg: number
    required_date: string
    requester_org_id: string
    organizations: { name: string } | null
  }
}
}

export default function ShipmentsScreen() {
  const router = useRouter()
  const { org, loading: orgLoading } = useOrg()
  const [requests, setRequests] = useState<RequestRow[] | null>(null)
  const [shipments, setShipments] = useState<ShipmentRow[] | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const isCarrier = org?.type === 'carrier'

  const load = useCallback(async () => {
    if (!org) return
    if (org.type === 'carrier') {
      const { data } = await supabase
        .from('shipments')
        .select(
          'id, request_id, status, tracking_code, shipment_requests(origin_address, destination_address, weight_kg, required_date, requester_org_id, organizations!shipment_requests_requester_org_id_fkey(name))',
        )
        .order('id', { ascending: false })
      setShipments((data as ShipmentRow[] | null) ?? [])
    } else {
      const { data } = await supabase
        .from('shipment_requests')
        .select(
          'id, origin_address, destination_address, weight_kg, required_date, status, total_cost_estimate, shipment_offers(count)',
        )
        .order('created_at', { ascending: false })
      setRequests((data as RequestRow[] | null) ?? [])
    }
  }, [org])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  async function handleRefresh() {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }

  if (orgLoading || (!isCarrier && requests === null) || (isCarrier && shipments === null)) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  if (isCarrier) {
    return (
      <View className="flex-1 bg-gray-50">
        <FlatList
          data={shipments}
          keyExtractor={(item) => item.id}
          contentContainerClassName="p-5 pb-12"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
          ListEmptyComponent={
            <View className="items-center rounded-xl border border-dashed border-gray-300 p-8">
              <Text className="text-center text-sm text-gray-400">
                Aún no tienes envíos asignados. Revisa el Marketplace para ofertar.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              className="mb-3 rounded-xl border border-gray-200 bg-white p-4"
              onPress={() => router.push(`/shipments/${item.request_id}`)}
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-sm font-semibold text-brand-600">{item.tracking_code}</Text>
                <StatusBadge status={item.status} />
              </View>
              <View className="mt-2 flex-row items-center justify-between">
                <Text className="text-sm text-gray-900 flex-1">
                  {item.shipment_requests.origin_address} → {item.shipment_requests.destination_address}
                </Text>
              </View>
              <View className="mt-1 flex-row items-center justify-between">
                <Text className="text-xs text-gray-500">
                  {formatWeight(item.shipment_requests.weight_kg)} · requerido{' '}
                  {formatDate(item.shipment_requests.required_date)}
                </Text>
                {item.shipment_requests.organizations?.name && (
                  <TouchableOpacity
                    onPress={(e) => {
                      e.stopPropagation()
                      router.push(`/org/${item.shipment_requests.requester_org_id}`)
                    }}
                  >
                    <Text className="text-xs font-semibold text-brand-600">
                      {item.shipment_requests.organizations.name}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          )}
        />
      </View>
    )
  }

  return (
    <View className="flex-1 bg-gray-50">
      <FlatList
        data={requests}
        keyExtractor={(item) => item.id}
        contentContainerClassName="p-5 pb-24"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        ListEmptyComponent={
          <View className="items-center rounded-xl border border-dashed border-gray-300 p-8">
            <Text className="text-center text-sm text-gray-400">
              Aún no tienes solicitudes. Crea la primera para recibir ofertas.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const offerCount = item.shipment_offers[0]?.count ?? 0
          return (
            <TouchableOpacity
              className="mb-3 rounded-xl border border-gray-200 bg-white p-4"
              onPress={() => router.push(`/shipments/${item.id}`)}
            >
              <View className="flex-row items-center justify-between">
                <Text className="flex-1 pr-2 text-sm font-medium text-gray-900" numberOfLines={1}>
                  {item.origin_address} → {item.destination_address}
                </Text>
                <StatusBadge status={item.status} />
              </View>
              <View className="mt-2 flex-row items-center justify-between">
                <Text className="text-xs text-gray-500">
                  {formatWeight(item.weight_kg)} · {formatDate(item.required_date)}
                  {item.total_cost_estimate != null && ` · ${formatCurrency(item.total_cost_estimate)}`}
                </Text>
                <Text className={`text-xs ${offerCount > 0 ? 'font-medium text-brand-600' : 'text-gray-400'}`}>
                  {offerCount} oferta{offerCount === 1 ? '' : 's'}
                </Text>
              </View>
            </TouchableOpacity>
          )
        }}
      />

      <TouchableOpacity
        className="absolute bottom-6 right-5 rounded-full bg-brand-600 px-5 py-3.5 shadow-lg"
        onPress={() => router.push('/shipments/new')}
      >
        <Text className="text-sm font-semibold text-white">+ Nueva solicitud</Text>
      </TouchableOpacity>
    </View>
  )
}
