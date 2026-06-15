import { formatRating } from '@logyx/shared/utils/format'
import { ratingLabel } from '@logyx/shared/domain/reputation'

const LABEL_STYLES: Record<string, string> = {
  Excelente: 'bg-green-50 text-green-700',
  Bueno: 'bg-sky-50 text-sky-700',
  Regular: 'bg-amber-50 text-amber-700',
  Bajo: 'bg-red-50 text-red-700',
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
  return (
    <span className="inline-flex items-center gap-1.5 text-xs">
      <span className="font-medium text-gray-900">⭐ {formatRating(rating)}</span>
      {showLabel && (
        <span className={`rounded-full px-2 py-0.5 font-medium ${LABEL_STYLES[label]}`}>{label}</span>
      )}
      {reviewCount != null && (
        <span className="text-gray-400">
          ({reviewCount} reseña{reviewCount === 1 ? '' : 's'})
        </span>
      )}
    </span>
  )
}
