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
import { formatCurrency, formatDateTime, formatRating } from '@logyx/shared/utils/format'
import { supabase } from '@/lib/supabase/client'
import { useOrg } from '@/lib/hooks/use-org'

interface Conversation {
  requestId: string
  counterpartyId: string
  counterpartyName: string
  counterpartyRating: number
  lastMessage: string | null
  lastPrice: number | null
  lastTime: string
  unread: number
  origin: string
  destination: string
}

export default function MessagesScreen() {
  const router = useRouter()
  const { org, loading: orgLoading } = useOrg()
  const [conversations, setConversations] = useState<Conversation[] | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    if (!org) return
    const myOrgId = org.id

    const { data: messages } = await supabase
      .from('messages')
      .select('id, request_id, carrier_org_id, sender_org_id, body, proposed_price, read, created_at')
      .or(`sender_org_id.eq.${myOrgId},carrier_org_id.eq.${myOrgId}`)
      .order('created_at', { ascending: false })

    if (!messages || messages.length === 0) {
      setConversations([])
      return
    }

    const requestIds = [...new Set(messages.map((m) => m.request_id))]
    const { data: requests } = await supabase
      .from('shipment_requests')
      .select('id, origin_address, destination_address, requester_org_id')
      .in('id', requestIds)

    const requestMap = new Map((requests ?? []).map((r) => [r.id, r]))

    const orgIds = [...new Set(messages.map((m) => m.carrier_org_id).concat(messages.map((m) => m.sender_org_id)))]
    const { data: orgs } = await supabase
      .from('organizations')
      .select('id, name, rating')
      .in('id', orgIds)
    const orgMap = new Map((orgs ?? []).map((o) => [o.id, { name: o.name, rating: o.rating }]))

    const convoMap = new Map<string, Conversation>()

    for (const m of messages) {
      const key = `${m.request_id}::${m.carrier_org_id}`
      if (convoMap.has(key)) continue
      const req = requestMap.get(m.request_id)
      if (!req) continue

      const isCarrier = m.carrier_org_id === myOrgId
      const counterpartyId = isCarrier ? req.requester_org_id : m.carrier_org_id
      const counterpartyInfo = orgMap.get(counterpartyId)

      const unread = messages.filter(
        (x) => x.request_id === m.request_id && x.carrier_org_id === m.carrier_org_id && x.sender_org_id !== myOrgId && !x.read,
      ).length

      const threadMessages = messages.filter(
        (x) => x.request_id === m.request_id && x.carrier_org_id === m.carrier_org_id,
      )
      const last = threadMessages[0]

      convoMap.set(key, {
        requestId: m.request_id,
        counterpartyId,
        counterpartyName: counterpartyInfo?.name ?? '—',
        counterpartyRating: counterpartyInfo?.rating ?? 0,
        lastMessage: last?.body ?? null,
        lastPrice: last?.proposed_price ?? null,
        lastTime: last?.created_at ?? '',
        unread,
        origin: req.origin_address,
        destination: req.destination_address,
      })
    }

    setConversations([...convoMap.values()].sort((a, b) => b.lastTime.localeCompare(a.lastTime)))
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

  if (orgLoading || conversations === null) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  return (
    <View className="flex-1 bg-gray-50">
      <FlatList
        data={conversations}
        keyExtractor={(item) => `${item.requestId}::${item.counterpartyId}`}
        contentContainerClassName="p-5 pb-12"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        ListHeaderComponent={
          <Text className="mb-4 text-lg font-black text-gray-900">Mensajes</Text>
        }
        ListEmptyComponent={
          <View className="items-center rounded-xl border border-dashed border-gray-300 p-8">
            <Text className="text-center text-sm text-gray-400">
              Sin conversaciones aún. Cuando negocies con un transportista o cliente, aparecerá aquí.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            className="mb-3 rounded-xl border border-gray-200 bg-white p-4"
            onPress={() => router.push(`/shipments/${item.requestId}`)}
          >
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-3">
                <View className="flex-row items-center gap-2">
                  <View className="h-7 w-7 items-center justify-center rounded-full bg-slate-200">
                    <Text className="text-[10px] font-black text-slate-600">
                      {item.counterpartyName.slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm font-bold text-gray-900" numberOfLines={1}>
                      {item.counterpartyName}
                    </Text>
                    <Text className="text-[10px] text-gray-500">
                      {item.origin} → {item.destination}
                    </Text>
                  </View>
                </View>
                <View className="mt-2">
                  {item.lastPrice != null ? (
                    <Text className="text-xs font-semibold text-amber-600">
                      💰 Contraoferta: {formatCurrency(item.lastPrice)}
                    </Text>
                  ) : item.lastMessage ? (
                    <Text className="text-xs text-gray-500" numberOfLines={1}>
                      {item.lastMessage}
                    </Text>
                  ) : (
                    <Text className="text-xs italic text-gray-400">Sin mensajes aún</Text>
                  )}
                </View>
              </View>
              <View className="items-end gap-1">
                <Text className="text-[9px] font-semibold uppercase text-gray-400">
                  {formatDateTime(item.lastTime)}
                </Text>
                {item.unread > 0 && (
                  <View className="rounded-full bg-red-500 px-1.5 py-0.5">
                    <Text className="text-[9px] font-black text-white">{item.unread}</Text>
                  </View>
                )}
              </View>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  )
}
