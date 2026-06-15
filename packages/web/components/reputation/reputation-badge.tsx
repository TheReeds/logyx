import { formatRating } from '@logyx/shared/utils/format'
import { ratingLabel } from '@logyx/shared/domain/reputation'
import { Badge } from '@/components/ui/badge'
import type { BadgeProps } from '@/components/ui/badge'

const LABEL_VARIANT: Record<string, BadgeProps['variant']> = {
  Excelente: 'success',
  Bueno: 'info',
  Regular: 'warning',
  Bajo: 'destructive',
}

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
      <span className="font-medium text-foreground">★ {formatRating(rating)}</span>
      {showLabel && (
        <Badge variant={LABEL_VARIANT[label] ?? 'secondary'} className="font-medium">
          {label}
        </Badge>
      )}
      {reviewCount != null && (
        <span className="text-muted-foreground">
          ({reviewCount} reseña{reviewCount === 1 ? '' : 's'})
        </span>
      )}
    </span>
  )
}
