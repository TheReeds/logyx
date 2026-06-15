import { useCallback, useState } from 'react'
import { ActivityIndicator, FlatList, Linking, Text, TouchableOpacity, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { formatDateTime } from '@logyx/shared/utils/format'
import { DOCUMENT_TYPE_LABELS } from '@logyx/shared/utils/status'
import type { DocumentType } from '@logyx/shared/types/domain'
import { supabase } from '@/lib/supabase/client'
import { useOrg } from '@/lib/hooks/use-org'

interface DocRow {
  id: string
  type: DocumentType
  file_url: string
  created_at: string
  shipments: {
    tracking_code: string
    shipment_requests: { origin_address: string; destination_address: string } | null
  } | null
  signedUrl: string | null
}

export default function DocumentsScreen() {
  const { org } = useOrg()
  const [docs, setDocs] = useState<DocRow[] | null>(null)

  const load = useCallback(async () => {
    if (!org) return
    const { data } = await supabase
      .from('documents')
      .select(
        'id, type, file_url, created_at, shipments(tracking_code, shipment_requests(origin_address, destination_address))',
      )
      .order('created_at', { ascending: false })

    const rows = (data as Omit<DocRow, 'signedUrl'>[] | null) ?? []
    const withUrls = await Promise.all(
      rows.map(async (d) => {
        const { data: signed } = await supabase.storage
          .from('shipment-documents')
          .createSignedUrl(d.file_url, 3600)
        return { ...d, signedUrl: signed?.signedUrl ?? null }
      }),
    )
    setDocs(withUrls)
  }, [org])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  if (docs === null) {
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
      data={docs}
      keyExtractor={(item) => item.id}
      ListEmptyComponent={
        <View className="items-center rounded-xl border border-dashed border-gray-300 p-8">
          <Text className="text-center text-sm text-gray-400">
            Aún no hay documentos. Entra al detalle de un envío para subir guías o evidencias.
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <View className="mb-3 rounded-xl border border-gray-200 bg-white p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-medium text-gray-900">{DOCUMENT_TYPE_LABELS[item.type]}</Text>
            {item.signedUrl ? (
              <TouchableOpacity onPress={() => Linking.openURL(item.signedUrl!)}>
                <Text className="text-sm font-medium text-brand-600">Ver</Text>
              </TouchableOpacity>
            ) : (
              <Text className="text-xs text-gray-400">No disponible</Text>
            )}
          </View>
          <Text className="mt-1 text-xs text-gray-500">
            {item.shipments?.shipment_requests
              ? `${item.shipments.shipment_requests.origin_address} → ${item.shipments.shipment_requests.destination_address}`
              : 'Envío'}
            {item.shipments?.tracking_code ? ` · ${item.shipments.tracking_code}` : ''} · {formatDateTime(item.created_at)}
          </Text>
        </View>
      )}
    />
  )
}
