// Feature 4.1 — Rutas reales (OpenRouteService vía Edge Function `ors-route`).

/** Resultado de la ruta real: distancia, duración y geometría [lat,lng] para el mapa. */
export interface RouteResult {
  distance_km: number
  duration_min: number
  geometry: [number, number][]
}

/** Duración legible a partir de minutos. */
export function formatDuration(minutes: number): string {
  if (!minutes || minutes <= 0) return '—'
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  if (h <= 0) return `${m} min`
  return m > 0 ? `${h} h ${m} min` : `${h} h`
}
