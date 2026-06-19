// Tipos de notificación del centro in-app (Feature 1.3).
export type NotificationType =
  | 'offer'
  | 'offer_accepted'
  | 'shipment_status'
  | 'review'
  | 'message'
  | 'counter_offer'
  | 'incident'
  | 'consolidation'

export const NOTIFICATION_ICONS: Record<string, string> = {
  offer: '📨',
  offer_accepted: '✅',
  shipment_status: '🚚',
  review: '⭐',
  message: '💬',
  counter_offer: '🤝',
  incident: '⚠️',
  consolidation: '🧩',
}
