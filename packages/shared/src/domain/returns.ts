// Feature 2.2 — Optimización de retornos (backhaul).
// Un transportista que termina (o va a terminar) un envío en la ciudad B puede
// tomar una carga abierta que salga cerca de B, evitando volver vacío. Si además
// esa carga regresa hacia el origen A del transportista, es un "retorno" ideal.
import type { GeoPoint } from '../types/domain.ts'
import { haversineDistance } from './costs.ts'

/** Tramo activo/reciente del transportista: dónde estará disponible (destination). */
export interface CarrierLeg {
  shipmentId: string
  origin: GeoPoint
  destination: GeoPoint
}

export interface OpenLoad {
  requestId: string
  origin: GeoPoint
  destination: GeoPoint
  weightKg: number
  costEstimate: number | null
}

export interface ReturnSuggestion {
  requestId: string
  /** Tramo que origina la sugerencia (dónde quedará disponible el camión). */
  fromShipmentId: string
  /** Distancia del punto de disponibilidad al recojo de la carga sugerida. */
  pickupDistanceKm: number
  /** True si la carga regresa hacia el origen del tramo (backhaul real). */
  isBackhaul: boolean
  /** 0..1: cercanía de recojo + bonus por backhaul. */
  score: number
}

export const RETURNS = {
  pickupRadiusKm: 75,
  backhaulRadiusKm: 100,
} as const

/**
 * Para cada carga abierta, evalúa el mejor tramo del transportista (el que lo
 * deja más cerca del recojo) y devuelve sugerencias rankeadas. Excluye cargas
 * propias por requestId si el llamador ya las filtró antes.
 */
export function findReturnLoads(
  legs: CarrierLeg[],
  loads: OpenLoad[],
  opts?: { pickupRadiusKm?: number; backhaulRadiusKm?: number },
): ReturnSuggestion[] {
  const pickupR = opts?.pickupRadiusKm ?? RETURNS.pickupRadiusKm
  const backhaulR = opts?.backhaulRadiusKm ?? RETURNS.backhaulRadiusKm
  const suggestions: ReturnSuggestion[] = []

  for (const load of loads) {
    let best: ReturnSuggestion | null = null
    for (const leg of legs) {
      const pickupDist = haversineDistance(leg.destination, load.origin)
      if (pickupDist > pickupR) continue
      const isBackhaul = haversineDistance(load.destination, leg.origin) <= backhaulR
      const proximity = 1 - pickupDist / pickupR // 1 = mismo punto
      const score = Math.max(0, Math.min(1, Math.round((proximity * 0.7 + (isBackhaul ? 0.3 : 0)) * 1000) / 1000))
      if (!best || score > best.score) {
        best = {
          requestId: load.requestId,
          fromShipmentId: leg.shipmentId,
          pickupDistanceKm: Math.round(pickupDist * 10) / 10,
          isBackhaul,
          score,
        }
      }
    }
    if (best) suggestions.push(best)
  }

  return suggestions.sort((a, b) => b.score - a.score)
}
