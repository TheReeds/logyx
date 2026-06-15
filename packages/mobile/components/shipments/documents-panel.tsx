import { useCallback, useEffect, useState } from 'react'
import { Linking, Text, TouchableOpacity, View } from 'react-native'
import * as ImagePicker from 'expo-image-picker'
import { decode } from 'base64-arraybuffer'
import { formatDateTime } from '@logyx/shared/utils/format'
import { DOCUMENT_TYPE_LABELS } from '@logyx/shared/utils/status'
import type { DocumentType } from '@logyx/shared/types/domain'
import { supabase } from '@/lib/supabase/client'

const BUCKET = 'shipment-documents'
const DOC_TYPES: DocumentType[] = ['guide', 'receipt', 'evidence', 'order']

interface DocRow {
  id: string
  type: DocumentType
  file_url: string
  created_at: string
  signedUrl: string | null
}

export function DocumentsPanel({ shipmentId }: { shipmentId: string }) {
  const [docs, setDocs] = useState<DocRow[] | null>(null)
  const [type, setType] = useState<DocumentType>('guide')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('documents')
      .select('id, type, file_url, created_at')
      .eq('shipment_id', shipmentId)
      .order('created_at', { ascending: false })

    const rows = data ?? []
    const withUrls = await Promise.all(
      rows.map(async (d) => {
        const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrl(d.file_url, 3600)
        return { ...d, signedUrl: signed?.signedUrl ?? null }
      }),
    )
    setDocs(withUrls)
  }, [shipmentId])

  useEffect(() => {
    load()
  }, [load])

  async function pickAndUpload(source: 'camera' | 'library') {
    setError(null)
    const perm =
      source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!perm.granted) {
      setError('Se necesita permiso para acceder a la cámara o galería.')
      return
    }

    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({ base64: true, quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            base64: true,
            quality: 0.7,
          })

    if (result.canceled || !result.assets[0]?.base64) return
    const asset = result.assets[0]

    setBusy(true)
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      setError('Sesión expirada.')
      setBusy(false)
      return
    }

    const ext = (asset.uri.split('.').pop() ?? 'jpg').toLowerCase()
    const path = `${shipmentId}/${Date.now()}.${ext}`

    const { error: upErr } = await supabase.storage
      .from(BUCKET)
      .upload(path, decode(asset.base64!), { contentType: asset.mimeType ?? 'image/jpeg' })
    if (upErr) {
      setError(upErr.message)
      setBusy(false)
      return
    }

    const { error: insErr } = await supabase
      .from('documents')
      .insert({ shipment_id: shipmentId, type, file_url: path, uploaded_by: user.id })
    if (insErr) {
      setError(insErr.message)
      setBusy(false)
      return
    }

    await load()
    setBusy(false)
  }

  return (
    <View className="rounded-xl border border-gray-200 bg-white p-4">
      <Text className="mb-3 text-sm font-semibold text-gray-900">Documentos</Text>

      {error && <Text className="mb-3 text-sm text-red-500">{error}</Text>}

      <View className="mb-3 flex-row flex-wrap gap-2">
        {DOC_TYPES.map((t) => (
          <TouchableOpacity
            key={t}
            onPress={() => setType(t)}
            className={`rounded-full border px-3 py-1 ${
              type === t ? 'border-brand-600 bg-brand-50' : 'border-gray-300'
            }`}
          >
            <Text className={`text-xs ${type === t ? 'font-semibold text-brand-700' : 'text-gray-600'}`}>
              {DOCUMENT_TYPE_LABELS[t]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View className="mb-4 flex-row gap-2">
        <TouchableOpacity
          className="flex-1 rounded-xl bg-brand-600 py-2.5"
          disabled={busy}
          onPress={() => pickAndUpload('library')}
        >
          <Text className="text-center text-sm font-semibold text-white">
            {busy ? 'Subiendo…' : '📁 Galería'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className="flex-1 rounded-xl border border-gray-300 bg-white py-2.5"
          disabled={busy}
          onPress={() => pickAndUpload('camera')}
        >
          <Text className="text-center text-sm font-medium text-gray-700">📷 Cámara</Text>
        </TouchableOpacity>
      </View>

      {docs === null ? (
        <Text className="text-sm text-gray-400">Cargando documentos…</Text>
      ) : docs.length === 0 ? (
        <View className="items-center rounded-lg border border-dashed border-gray-300 p-6">
          <Text className="text-center text-sm text-gray-400">
            Sin documentos aún. Sube la guía, comprobante o evidencia de entrega.
          </Text>
        </View>
      ) : (
        docs.map((d) => (
          <View key={d.id} className="mb-2 flex-row items-center justify-between rounded-lg border border-gray-200 p-3">
            <View className="flex-1 pr-2">
              <Text className="text-sm font-medium text-gray-900">{DOCUMENT_TYPE_LABELS[d.type]}</Text>
              <Text className="text-xs text-gray-400">{formatDateTime(d.created_at)}</Text>
            </View>
            {d.signedUrl ? (
              <TouchableOpacity onPress={() => Linking.openURL(d.signedUrl!)}>
                <Text className="text-sm font-medium text-brand-600">Ver</Text>
              </TouchableOpacity>
            ) : (
              <Text className="text-xs text-gray-400">No disponible</Text>
            )}
          </View>
        ))
      )}
    </View>
  )
}
