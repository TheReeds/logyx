import { useCallback, useState } from 'react'
import { ActivityIndicator, FlatList, Text, TouchableOpacity, View } from 'react-native'
import { useFocusEffect, useRouter, type Href } from 'expo-router'
import { formatDateTime } from '@logyx/shared/utils/format'
import { NOTIFICATION_ICONS } from '@logyx/shared/utils/notifications'
import { supabase } from '@/lib/supabase/client'

interface NotificationRow {
  id: string
  type: string
  title: string
  body: string | null
  link: string | null
  read: boolean
  created_at: string
}

export default function NotificationsScreen() {
  const router = useRouter()
  const [items, setItems] = useState<NotificationRow[] | null>(null)

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('notifications')
      .select('id, type, title, body, link, read, created_at')
      .order('created_at', { ascending: false })
      .limit(50)
    setItems(data ?? [])
  }, [])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  async function markAllRead() {
    await supabase.from('notifications').update({ read: true }).eq('read', false)
    setItems((prev) => prev?.map((n) => ({ ...n, read: true })) ?? null)
  }

  async function open(n: NotificationRow) {
    if (!n.read) {
      await supabase.from('notifications').update({ read: true }).eq('id', n.id)
      setItems((prev) => prev?.map((x) => (x.id === n.id ? { ...x, read: true } : x)) ?? null)
    }
    if (n.link) router.push(n.link as Href)
  }

  if (items === null) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  return (
    <FlatList
      className="flex-1 bg-gray-50"
      contentContainerClassName="p-5 pb-12"
      data={items}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <View className="mb-4 flex-row items-center justify-between">
          <Text className="text-2xl font-bold text-gray-900">Notificaciones</Text>
          {items.some((n) => !n.read) && (
            <Text className="text-sm font-medium text-brand-600" onPress={markAllRead}>
              Marcar leídas
            </Text>
          )}
        </View>
      }
      ListEmptyComponent={
        <View className="items-center rounded-xl border border-dashed border-gray-300 p-8">
          <Text className="text-center text-sm text-gray-400">Sin notificaciones.</Text>
        </View>
      }
      renderItem={({ item }) => (
        <TouchableOpacity
          onPress={() => open(item)}
          className={`mb-2 flex-row gap-2 rounded-xl border border-gray-200 p-3 ${item.read ? 'bg-white' : 'bg-brand-50'}`}
        >
          <Text>{NOTIFICATION_ICONS[item.type] ?? '🔔'}</Text>
          <View className="flex-1">
            <Text className="text-sm font-medium text-gray-900">{item.title}</Text>
            {item.body && <Text className="text-xs text-gray-500">{item.body}</Text>}
            <Text className="text-[10px] text-gray-400">{formatDateTime(item.created_at)}</Text>
          </View>
          {!item.read && <View className="mt-1 h-2 w-2 rounded-full bg-brand-600" />}
        </TouchableOpacity>
      )}
    />
  )
}
