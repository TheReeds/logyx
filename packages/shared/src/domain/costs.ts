import type { CargoType, CostBreakdown, GeoPoint } from '../types/domain.ts'
import {
  CARGO_RATE,
  FUEL_SURCHARGE_RATE,
  HANDLING_FEE_HEAVY,
  HANDLING_FEE_LIGHT,
  TOLL_TABLE,
} from '../utils/constants.ts'

const EARTH_RADIUS_KM = 6371

export function haversineDistance(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h))
}

export function estimateTolls(origin: GeoPoint, destination: GeoPoint): number {
  // Estimación heurística basada en la distancia entre peajes y la ruta
  // En producción reemplazar con la API de OpenRouteService (avoid tolls + toll calculation)
  const distance = haversineDistance(origin, destination)

  // Asumimos que si la distancia supera ciertos umbrales, se cruzan ciertos tramos
  if (distance < 100) return 0
  if (distance < 300) return TOLL_TABLE[0]!.cost
  if (distance < 500) return (TOLL_TABLE[0]!.cost + TOLL_TABLE[1]!.cost)
  if (distance < 800) return TOLL_TABLE.slice(0, 3).reduce((s, t) => s + t.cost, 0)
  return TOLL_TABLE.reduce((s, t) => s + t.cost, 0)
}

export function calculateBaseCost(
  distanceKm: number,
  weightKg: number,
  cargoType: CargoType,
): number {
  const rate = CARGO_RATE[cargoType]
  const weightTons = weightKg / 1000
  return distanceKm * weightTons * rate
}

export function calculateCost(
  origin: GeoPoint,
  destination: GeoPoint,
  weightKg: number,
  cargoType: CargoType,
  /** Distancia real (p.ej. de OpenRouteService). Si se omite, usa haversine. */
  distanceKmOverride?: number,
): CostBreakdown {
  const distanceKm =
    distanceKmOverride != null && distanceKmOverride > 0
      ? Math.round(distanceKmOverride * 10) / 10
      : Math.round(haversineDistance(origin, destination) * 10) / 10
  const baseCost = Math.round(calculateBaseCost(distanceKm, weightKg, cargoType) * 100) / 100
  const tollEstimate = estimateTolls(origin, destination)
  const fuelSurcharge = Math.round(baseCost * FUEL_SURCHARGE_RATE * 100) / 100
  const handlingFee = weightKg >= 1000 ? HANDLING_FEE_HEAVY : HANDLING_FEE_LIGHT
  const totalEstimate = Math.round((baseCost + tollEstimate + fuelSurcharge + handlingFee) * 100) / 100

  return { distanceKm, baseCost, tollEstimate, fuelSurcharge, handlingFee, totalEstimate }
}
