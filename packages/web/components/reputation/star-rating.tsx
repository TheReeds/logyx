'use client'

export function StarRating({
  value,
  onChange,
  size = 'md',
}: {
  value: number
  onChange?: (v: number) => void
  size?: 'sm' | 'md'
}) {
  const cls = size === 'sm' ? 'text-base' : 'text-2xl'
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = n <= value
        const star = (
          <span className={filled ? 'text-amber-400' : 'text-muted-foreground/30'}>★</span>
        )
        return onChange ? (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`${cls} leading-none transition-transform hover:scale-110`}
            aria-label={`${n} estrellas`}
          >
            {star}
          </button>
        ) : (
          <span key={n} className={`${cls} leading-none`}>
            {star}
          </span>
        )
      })}
    </div>
  )
}
