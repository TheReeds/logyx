import { useCallback, useState } from 'react'
import { ActivityIndicator, FlatList, Text, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { formatDate, formatRating } from '@logyx/shared/utils/format'
import { ratingLabel } from '@logyx/shared/domain/reputation'
import { supabase } from '@/lib/supabase/client'
import { useOrg } from '@/lib/hooks/use-org'
import { StarRating } from '@/components/reputation/star-rating'

interface ReviewRow {
  id: string
  rating: number
  punctuality: number
  comment: string | null
  created_at: string
  organizations: { name: string } | null
}

export default function ReputationScreen() {
  const { org } = useOrg()
  const [rating, setRating] = useState<number | null>(null)
  const [reviews, setReviews] = useState<ReviewRow[] | null>(null)

  const load = useCallback(async () => {
    if (!org) return
    const [{ data: orgRow }, { data: list }] = await Promise.all([
      supabase.from('organizations').select('rating').eq('id', org.id).maybeSingle(),
      supabase
        .from('reviews')
        .select('id, rating, punctuality, comment, created_at, organizations!reviews_reviewer_org_id_fkey(name)')
        .eq('reviewed_org_id', org.id)
        .order('created_at', { ascending: false }),
    ])
    setRating(orgRow?.rating ?? 0)
    setReviews((list as ReviewRow[] | null) ?? [])
  }, [org])

  useFocusEffect(
    useCallback(() => {
      load()
    }, [load]),
  )

  if (rating === null || reviews === null) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    )
  }

  const avgPunctuality =
    reviews.length > 0 ? reviews.reduce((a, r) => a + r.punctuality, 0) / reviews.length : 0

  return (
    <FlatList
      className="flex-1 bg-gray-50"
      contentContainerClassName="p-5 pb-12"
      data={reviews}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <View className="mb-4">
          <Text className="mb-4 text-2xl font-bold text-gray-900">Mi Reputación</Text>
          <View className="rounded-xl border border-gray-200 bg-white p-5">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-4xl font-bold text-gray-900">{formatRating(rating)}</Text>
                <Text className="mt-1 text-sm text-gray-500">
                  {ratingLabel(rating)} · {reviews.length} reseña{reviews.length === 1 ? '' : 's'}
                </Text>
              </View>
              <View className="items-end">
                <Text className="mb-1 text-sm text-gray-500">Puntualidad prom.</Text>
                {reviews.length > 0 ? (
                  <StarRating value={Math.round(avgPunctuality)} size="sm" />
                ) : (
                  <Text className="text-gray-400">—</Text>
                )}
              </View>
            </View>
          </View>
          <Text className="mb-1 mt-6 text-sm font-semibold text-gray-900">Reseñas recibidas</Text>
        </View>
      }
      ListEmptyComponent={
        <View className="items-center rounded-xl border border-dashed border-gray-300 p-8">
          <Text className="text-center text-sm text-gray-400">
            Aún no tienes reseñas. Completa envíos para construir tu reputación.
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <View className="mb-3 rounded-xl border border-gray-200 bg-white p-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-medium text-gray-900">
              {item.organizations?.name ?? 'Organización'}
            </Text>
            <Text className="text-xs text-gray-400">{formatDate(item.created_at)}</Text>
          </View>
          <View className="mt-2 flex-row items-center gap-4">
            <StarRating value={item.rating} size="sm" />
            <Text className="text-xs text-gray-500">Puntualidad: {item.punctuality}/5</Text>
          </View>
          {item.comment && <Text className="mt-2 text-sm text-gray-600">{item.comment}</Text>}
        </View>
      )}
    />
  )
}
