import { useState } from 'react'
import { Alert, Text, TextInput, TouchableOpacity, View } from 'react-native'
import { createReviewSchema } from '@logyx/shared/schemas/review'
import { supabase } from '@/lib/supabase/client'
import { StarRating } from '@/components/reputation/star-rating'

/** Calificación post-entrega. Se muestra al participante que aún no calificó. */
export function ReviewForm({
  shipmentId,
  reviewedOrgId,
  reviewedOrgName,
  onSubmitted,
}: {
  shipmentId: string
  reviewedOrgId: string
  reviewedOrgName: string
  onSubmitted?: () => void
}) {
  const [rating, setRating] = useState(0)
  const [punctuality, setPunctuality] = useState(0)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit() {
    setError(null)
    const parsed = createReviewSchema.safeParse({
      shipmentId,
      reviewedOrgId,
      rating,
      punctuality,
      comment: comment.trim() || undefined,
    })
    if (!parsed.success) {
      setError('Asigna calificación y puntualidad de 1 a 5 estrellas.')
      return
    }

    setBusy(true)
    const { error: rpcError } = await supabase.rpc('submit_review', {
      shipment_uuid: shipmentId,
      rating_value: rating,
      punctuality_value: punctuality,
      comment_value: comment.trim() || null,
    })
    setBusy(false)
    if (rpcError) {
      setError(rpcError.message)
      return
    }
    Alert.alert('¡Gracias!', 'Tu calificación fue registrada.')
    onSubmitted?.()
  }

  return (
    <View className="rounded-xl border border-gray-200 bg-white p-4">
      <Text className="text-sm font-semibold text-gray-900">Calificar a {reviewedOrgName}</Text>
      <Text className="mb-4 mt-0.5 text-xs text-gray-500">
        Tu reseña ayuda a construir confianza en la red.
      </Text>

      {error && <Text className="mb-3 text-sm text-red-500">{error}</Text>}

      <Text className="mb-1 text-sm text-gray-700">Calificación general</Text>
      <StarRating value={rating} onChange={setRating} />

      <Text className="mb-1 mt-4 text-sm text-gray-700">Puntualidad</Text>
      <StarRating value={punctuality} onChange={setPunctuality} />

      <Text className="mb-1 mt-4 text-sm text-gray-700">Comentario (opcional)</Text>
      <TextInput
        value={comment}
        onChangeText={setComment}
        maxLength={500}
        multiline
        numberOfLines={3}
        placeholder="¿Cómo fue la experiencia?"
        className="rounded-lg border border-gray-300 p-2 text-sm"
        textAlignVertical="top"
      />

      <TouchableOpacity
        className="mt-4 rounded-xl bg-brand-600 py-2.5"
        disabled={busy}
        onPress={submit}
      >
        <Text className="text-center text-sm font-semibold text-white">
          {busy ? 'Enviando…' : 'Enviar calificación'}
        </Text>
      </TouchableOpacity>
    </View>
  )
}
