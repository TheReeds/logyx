import type { DocumentType, OfferStatus, ShipmentStatus } from '../types/domain.ts'

export const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  open: 'Abierta',
  matched: 'Asignada',
  pending: 'Por recoger',
  picked_up: 'Recogido',
  in_transit: 'En tránsito',
  delivered: 'Entregado',
  cancelled: 'Cancelada',
  issue: 'Con incidencia',
}

export const OFFER_STATUS_LABELS: Record<OfferStatus, string> = {
  pending: 'Pendiente',
  accepted: 'Aceptada',
  rejected: 'Rechazada',
  expired: 'Expirada',
}

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  order: 'Orden de servicio',
  guide: 'Guía de remisión',
  receipt: 'Comprobante',
  evidence: 'Evidencia de entrega',
}

// ─── Ciclo de vida operativo de un envío (Fase 3) ──────────────────────────────

/** Estados por los que avanza un envío, en orden. Espeja advance_shipment(). */
export const SHIPMENT_FLOW = ['pending', 'picked_up', 'in_transit', 'delivered'] as const

export type ShipmentFlowStatus = (typeof SHIPMENT_FLOW)[number]

/** Pasos del timeline con su etiqueta para el transportista. */
export const SHIPMENT_FLOW_STEPS: { status: ShipmentFlowStatus; actionLabel: string }[] = [
  { status: 'pending', actionLabel: 'Asignado' },
  { status: 'picked_up', actionLabel: 'Marcar recogido' },
  { status: 'in_transit', actionLabel: 'Iniciar tránsito' },
  { status: 'delivered', actionLabel: 'Marcar entregado' },
]

/** Siguiente estado del flujo lineal, o null si ya está entregado / fuera de flujo. */
export function nextShipmentStatus(status: ShipmentStatus): ShipmentFlowStatus | null {
  const i = (SHIPMENT_FLOW as readonly ShipmentStatus[]).indexOf(status)
  if (i === -1 || i === SHIPMENT_FLOW.length - 1) return null
  return SHIPMENT_FLOW[i + 1] ?? null
}

/** Índice del estado dentro del flujo (para resaltar el timeline). -1 si no aplica. */
export function shipmentFlowIndex(status: ShipmentStatus): number {
  return (SHIPMENT_FLOW as readonly ShipmentStatus[]).indexOf(status)
}

/** Garantía de servicio: toda solicitud abierta debería recibir oferta en ≤24h. */
export const OFFER_SLA_HOURS = 24

/** Horas transcurridas desde una fecha ISO hasta ahora. */
export function hoursSince(iso: string): number {
  return (Date.now() - new Date(iso).getTime()) / 36e5
}

/**
 * Una solicitud incumple la garantía si sigue abierta, lleva más de
 * OFFER_SLA_HOURS publicada y aún no recibió ninguna oferta. El operador
 * debería intervenir (asignación manual).
 */
export function offerSlaBreached(
  status: ShipmentStatus,
  createdAt: string,
  offersCount: number,
): boolean {
  return status === 'open' && offersCount === 0 && hoursSince(createdAt) > OFFER_SLA_HOURS
}
