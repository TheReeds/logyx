import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { SHIPMENT_STATUS_LABELS, OFFER_STATUS_LABELS } from '@logyx/shared/utils/status'
import { Badge } from '@/components/ui/badge'
import type { BadgeProps } from '@/components/ui/badge'

export { SHIPMENT_STATUS_LABELS, OFFER_STATUS_LABELS }

const STATUS_VARIANT: Record<ShipmentStatus, BadgeProps['variant']> = {
  open: 'info',
  matched: 'secondary',
  pending: 'warning',
  picked_up: 'warning',
  in_transit: 'info',
  delivered: 'success',
  cancelled: 'neutral',
  issue: 'destructive',
}

export function StatusBadge({ status }: { status: ShipmentStatus }) {
  return <Badge variant={STATUS_VARIANT[status]}>{SHIPMENT_STATUS_LABELS[status]}</Badge>
}
