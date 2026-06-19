import { cn } from '@/lib/utils'

interface ProgressBarProps {
  value: number
  label?: string
  count?: number
  countLabel?: string
  color?: 'primary' | 'warning' | 'muted'
  className?: string
}

const BAR_COLORS = {
  primary: 'bg-primary',
  warning: 'bg-warning',
  muted: 'bg-muted-foreground/40',
}

export function ProgressBar({ value, label, count, countLabel, color = 'primary', className }: ProgressBarProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {(label || count !== undefined) && (
        <div className="flex items-center justify-between text-xs font-bold text-foreground">
          {label && <span className="uppercase tracking-wider">{label}</span>}
          {count !== undefined && <span className={cn('text-muted-foreground')}>{count} {countLabel ?? 'Envíos'}</span>}
        </div>
      )}
      <div className="h-3.5 w-full bg-muted rounded-full overflow-hidden">
        <div
          className={cn('h-full rounded-full transition-all duration-500', BAR_COLORS[color])}
          style={{ width: `${Math.min(value, 100)}%` }}
        />
      </div>
    </div>
  )
}
