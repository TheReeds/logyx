import type { ShipmentStatus } from '@logyx/shared/types/domain'
import { SHIPMENT_STATUS_LABELS, OFFER_STATUS_LABELS } from '@logyx/shared/utils/status'

export { SHIPMENT_STATUS_LABELS, OFFER_STATUS_LABELS }

export const SHIPMENT_STATUS_STYLES: Record<ShipmentStatus, string> = {
  open: 'bg-blue-50 text-blue-700',
  matched: 'bg-violet-50 text-violet-700',
  pending: 'bg-amber-50 text-amber-700',
  picked_up: 'bg-amber-50 text-amber-700',
  in_transit: 'bg-sky-50 text-sky-700',
  delivered: 'bg-green-50 text-green-700',
  cancelled: 'bg-gray-100 text-gray-500',
  issue: 'bg-red-50 text-red-700',
}

export function StatusBadge({ status }: { status: ShipmentStatus }) {
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${SHIPMENT_STATUS_STYLES[status]}`}>
      {SHIPMENT_STATUS_LABELS[status]}
    </span>
  )
}
