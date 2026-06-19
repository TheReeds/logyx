import { useCallback, useState } from 'react'
import { ActivityIndicator, FlatList, Text, TouchableOpacity, View } from 'react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { formatCurrency, formatWeight } from '@logyx/shared/utils/format'
import { findReturnLoads, type CarrierLeg, type OpenLoad, type ReturnSuggestion } from '@logyx/shared/domain/returns'
import { supabase } from '@/lib/supabase/client'
import { useOrg } from '@/lib/hooks/use-org'

interface Meta {
  originLabel: string
  destinationLabel: string
  weightKg: number
  costEstimate: number | null
  requesterName: string
}

export default function ReturnsScreen() {
  const { org, loading: orgLoading } = useOrg()
  const router = useRouter()
  const [legs, setLegs] = useState<CarrierLeg[]>([])
  const [loads, setLoads] = useState<OpenLoad[]>([])
  const [meta, setMeta] = useState<Record<string, Meta>>({})
  const [ready, setReady] = useState(false)

  const load = useCallback(async () => {
    if (!org) return
    const [{ data: legRows }, { data: openRows }] = await Promise.all([
      supabase
        .from('shipments')
        .select('id, shipment_requests(origin_lat, origin_lng, destination_lat, destination_lng)')
        .eq('carrier_org_id', org.id)
        .in('status', ['picked_up', 'in_transit', 'delivered'])
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('shipment_requests')
        .select(
          'id, requester_org_id, origin_address, destination_address, origin_lat, origin_lng, destination_lat, destination_lng, weight_kg, total_cost_estimate, organizations(name), shipment_offers(carrier_org_id)',
        )
        .eq('status', 'open')
        .limit(100),
    ])

    type LegRow = {
      id: string
      shipment_requests: {
        origin_lat: number | null
        origin_lng: number | null
        destination_lat: number | null
        destination_lng: number | null
      } | null
    }
    type OpenRow = {
      id: string
      requester_org_id: string
      origin_address: string
      destination_address: string
      origin_lat: number | null
      origin_lng: number | null
      destination_lat: number | null
      destination_lng: number | null
      weight_kg: number
      total_cost_estimate: number | null
      organizations: { name: string } | null
      shipment_offers: { carrier_org_id: string }[]
    }

    const ls: CarrierLeg[] = ((legRows as LegRow[] | null) ?? [])
      .filter((s) => s.shipment_requests?.origin_lat != null && s.shipment_requests?.destination_lat != null)
      .map((s) => ({
        shipmentId: s.id,
        origin: { lat: s.shipment_requests!.origin_lat as number, lng: s.shipment_requests!.origin_lng as number },
        destination: {
          lat: s.shipment_requests!.destination_lat as number,
          lng: s.shipment_requests!.destination_lng as number,
        },
      }))

    const open = ((openRows as OpenRow[] | null) ?? []).filter(
      (r) =>
        r.requester_org_id !== org.id &&
        r.origin_lat != null &&
        r.destination_lat != null &&
        !r.shipment_offers.some((o) => o.carrier_org_id === org.id),
    )

    const m: Record<string, Meta> = {}
    open.forEach((r) => {
      m[r.id] = {
        originLabel: r.origin_address,
        destinationLabel: r.destination_address,
        weightKg: r.weight_kg,
        costEstimate: r.total_cost_estimate,
        requesterName: r.organizations?.name ?? '—',
      }
    })

    setLegs(ls)
    setLoads(
      open.map((r) => ({
        requestId: r.id,
        origin: { lat: r.origin_lat as number, lng: r.origin_lng as number },
        destination: { lat: r.destination_lat as number, lng: r.destination_lng as number },
        weightKg: r.weight_kg,
        costEstimate: r.total_cost_estimate,
      })),
    )
    setMeta(m)
    setReady(true)
  }, [org])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  if (orgLoading || !ready) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  if (org?.type !== 'carrier') {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 p-8">
        <Text className="text-center text-sm text-gray-500">Sección disponible solo para transportistas.</Text>
      </View>
    )
  }

  const suggestions: ReturnSuggestion[] = findReturnLoads(legs, loads)

  return (
    <FlatList
      className="flex-1 bg-gray-50"
      contentContainerClassName="p-5 pb-12"
      data={suggestions}
      keyExtractor={(s) => s.requestId}
      ListHeaderComponent={
        <View className="mb-4">
          <Text className="text-2xl font-bold text-gray-900">Cargas de retorno</Text>
          <Text className="mt-0.5 text-sm text-gray-500">
            Cargas abiertas cerca de tus destinos para no volver vacío.
          </Text>
        </View>
      }
      ListEmptyComponent={
        <View className="items-center rounded-xl border border-dashed border-gray-300 p-8">
          <Text className="text-center text-sm text-gray-400">
            {legs.length === 0
              ? 'Aún no tienes envíos en curso o recientes.'
              : 'No hay cargas de retorno sugeridas por ahora.'}
          </Text>
        </View>
      }
      renderItem={({ item }) => {
        const m = meta[item.requestId]
        if (!m) return null
        return (
          <View className="mb-3 rounded-xl border border-gray-200 bg-white p-4">
            <View className="flex-row items-start justify-between">
              <Text className="flex-1 pr-2 text-sm font-semibold text-gray-900">
                {m.originLabel} → {m.destinationLabel}
              </Text>
              {m.costEstimate != null && (
                <Text className="text-sm font-bold text-gray-900">{formatCurrency(m.costEstimate)}</Text>
              )}
            </View>
            <Text className="mt-1 text-xs text-gray-500">
              {m.requesterName} · {formatWeight(m.weightKg)} · recojo a {item.pickupDistanceKm} km
            </Text>
            <View className="mt-2 flex-row items-center gap-2">
              {item.isBackhaul && (
                <View className="rounded-full bg-emerald-100 px-2 py-0.5">
                  <Text className="text-[10px] font-semibold text-emerald-700">↩ Retorno a tu base</Text>
                </View>
              )}
              <View className="rounded-full bg-gray-100 px-2 py-0.5">
                <Text className="text-[10px] text-gray-600">Afinidad {Math.round(item.score * 100)}%</Text>
              </View>
            </View>
            <TouchableOpacity
              className="mt-3 rounded-xl border border-brand-600 py-2.5"
              onPress={() => router.push('/marketplace')}
            >
              <Text className="text-center text-sm font-semibold text-brand-600">Ofertar en marketplace</Text>
            </TouchableOpacity>
          </View>
        )
      }}
    />
  )
}
