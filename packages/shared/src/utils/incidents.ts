// Incidencias / disputas (Feature 1.6).

export type IncidentCategory = 'damage' | 'delay' | 'loss' | 'payment' | 'other'

export const INCIDENT_CATEGORIES: IncidentCategory[] = ['damage', 'delay', 'loss', 'payment', 'other']

export const INCIDENT_CATEGORY_LABELS: Record<IncidentCategory, string> = {
  damage: 'Daño de mercancía',
  delay: 'Retraso',
  loss: 'Pérdida / faltante',
  payment: 'Problema de pago',
  other: 'Otro',
}

export const INCIDENT_CATEGORY_ICONS: Record<string, string> = {
  damage: '📦',
  delay: '⏰',
  loss: '❓',
  payment: '💳',
  other: '⚠️',
}

export const INCIDENT_STATUS_LABELS: Record<string, string> = {
  open: 'Abierta',
  resolved: 'Resuelta',
}
