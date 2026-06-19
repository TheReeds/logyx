import { CheckCircle2, AlertTriangle, Truck, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface TimelineItem {
  type: 'success' | 'info' | 'warning'
  title: string
  subtitle: string
  time: string
}

const NODE_MAP: Record<TimelineItem['type'], { icon: LucideIcon; border: string; text: string }> = {
  success: { icon: CheckCircle2, border: 'border-success text-success', text: 'text-success' },
  warning: { icon: AlertTriangle, border: 'border-warning text-warning', text: 'text-warning' },
  info: { icon: Truck, border: 'border-info-bg text-primary', text: 'text-primary' },
}

interface ActivityTimelineProps {
  items: TimelineItem[]
  className?: string
}

export function ActivityTimeline({ items, className }: ActivityTimelineProps) {
  if (items.length === 0) return null

  return (
    <div className={cn('relative pl-6 space-y-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-muted', className)}>
      {items.map((item, idx) => {
        const node = NODE_MAP[item.type]
        const Icon = node.icon
        return (
          <div key={idx} className="relative flex items-start gap-3 text-xs">
            <div className={cn(
              'absolute -left-[21px] flex h-[23px] w-[23px] items-center justify-center rounded-full border bg-card',
              node.border,
            )}>
              <Icon className="h-3.5 w-3.5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-foreground truncate">{item.title}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{item.subtitle}</p>
              <p className="text-[10px] font-semibold text-muted-foreground uppercase mt-1 tracking-wider">{item.time}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
