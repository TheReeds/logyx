import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

const ACCENT_MAP = {
  default: { iconBg: 'bg-info-bg text-primary', badge: '' },
  success: { iconBg: 'bg-success-bg text-success', badge: 'bg-success-bg text-success border-none' },
  warning: { iconBg: 'bg-warning-bg text-warning', badge: 'bg-warning-bg text-warning-foreground border-none' },
  muted: { iconBg: 'bg-muted text-muted-foreground', badge: 'bg-muted text-muted-foreground border-none' },
} as const

interface KpiCardProps {
  icon: React.ReactNode
  label: string
  value: string | number
  badge?: string
  accent?: keyof typeof ACCENT_MAP
  children?: React.ReactNode
}

export function KpiCard({ icon, label, value, badge, accent = 'default', children }: KpiCardProps) {
  const styles = ACCENT_MAP[accent]
  return (
    <Card className="border border-border shadow-sm bg-card">
      <CardContent className="p-5 flex flex-col justify-between h-full">
        <div className="flex items-center justify-between">
          <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full', styles.iconBg)}>
            {icon}
          </div>
          {badge && (
            <Badge variant="outline" className={cn('text-[9px] font-bold px-2 py-0.5 rounded-full uppercase', styles.badge)}>
              {badge}
            </Badge>
          )}
        </div>
        <div className="mt-4">
          <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">{label}</p>
          <p className="text-2xl font-black text-foreground mt-1">{value}</p>
          {children}
        </div>
      </CardContent>
    </Card>
  )
}
