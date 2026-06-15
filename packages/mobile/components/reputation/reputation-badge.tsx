import { Text, View } from 'react-native'
import { formatRating } from '@logyx/shared/utils/format'
import { ratingLabel } from '@logyx/shared/domain/reputation'

const LABEL_STYLES: Record<string, { bg: string; text: string }> = {
  Excelente: { bg: 'bg-green-50', text: 'text-green-700' },
  Bueno: { bg: 'bg-sky-50', text: 'text-sky-700' },
  Regular: { bg: 'bg-amber-50', text: 'text-amber-700' },
  Bajo: { bg: 'bg-red-50', text: 'text-red-700' },
}

/** Insignia compacta de reputación: estrella + valor + etiqueta cualitativa. */
export function ReputationBadge({
  rating,
  reviewCount,
  showLabel = true,
}: {
  rating: number
  reviewCount?: number
  showLabel?: boolean
}) {
  const label = ratingLabel(rating)
  const style = LABEL_STYLES[label]
  return (
    <View className="flex-row items-center gap-1.5">
      <Text className="text-xs font-medium text-gray-900">⭐ {formatRating(rating)}</Text>
      {showLabel && style && (
        <View className={`rounded-full px-2 py-0.5 ${style.bg}`}>
          <Text className={`text-xs font-medium ${style.text}`}>{label}</Text>
        </View>
      )}
      {reviewCount != null && (
        <Text className="text-xs text-gray-400">
          ({reviewCount} reseña{reviewCount === 1 ? '' : 's'})
        </Text>
      )}
    </View>
  )
}
