// Feature 2.1 — Consolidación inteligente de carga.
// Agrupa solicitudes abiertas con rutas y fechas compatibles para llenar un solo
// camión: una sola corrida de transporte en vez de N. El ahorro proviene de
// compartir el costo base de distancia; se reparte proporcionalmente al peso.
import type { CargoType, GeoPoint } from '../types/domain.ts'
import { calculateCost, haversineDistance } from './costs.ts'

export interface ConsolidatableRequest {
  id: string
  requesterOrgId: string
  origin: GeoPoint
  destination: GeoPoint
  weightKg: number
  cargoType: CargoType
  /** Fecha de recojo requerida (ISO). */
  requiredDate: string
  /** Estimación individual previa, si existe. */
  costEstimate: number | null
}

export interface ConsolidationMemberShare {
  requestId: string
  requesterOrgId: string
  weightKg: number
  individualEstimate: number
  consolidatedShare: number
  savings: number
}

export interface ConsolidationGroup {
  leadRequestId: string
  memberRequestIds: string[]
  routeMatchScore: number
  consolidatedPrice: number
  totalIndividual: number
  totalSavings: number
  shares: ConsolidationMemberShare[]
}

export const CONSOLIDATION = {
  originRadiusKm: 30,
  destRadiusKm: 30,
  dateWindowHours: 48,
  maxGroupWeightKg: 30000,
} as const

function individualEstimate(r: ConsolidatableRequest): number {
  if (r.costEstimate != null && r.costEstimate > 0) return r.costEstimate
  return calculateCost(r.origin, r.destination, r.weightKg, r.cargoType).totalEstimate
}

function round2(n: number): number {
  return Math.round(n * 100) / 100
}

function buildGroup(members: ConsolidatableRequest[]): ConsolidationGroup {
  const lead = members[0]!
  const totalWeight = members.reduce((s, m) => s + m.weightKg, 0)

  // Tipo de carga dominante (la categoría con más peso) para la corrida consolidada
  const weightByType = new Map<CargoType, number>()
  for (const m of members) weightByType.set(m.cargoType, (weightByType.get(m.cargoType) ?? 0) + m.weightKg)
  let dominantType: CargoType = lead.cargoType
  let maxW = -1
  for (const [t, w] of weightByType) if (w > maxW) { maxW = w; dominantType = t }

  // Una sola corrida sobre la ruta del líder con el peso combinado
  const consolidated = calculateCost(lead.origin, lead.destination, totalWeight, dominantType)
  const consolidatedPrice = consolidated.totalEstimate

  const shares: ConsolidationMemberShare[] = members.map((m) => {
    const ind = round2(individualEstimate(m))
    const share = round2(consolidatedPrice * (m.weightKg / totalWeight))
    return {
      requestId: m.id,
      requesterOrgId: m.requesterOrgId,
      weightKg: m.weightKg,
      individualEstimate: ind,
      consolidatedShare: share,
      savings: round2(ind - share),
    }
  })

  const totalIndividual = round2(shares.reduce((s, x) => s + x.individualEstimate, 0))
  const totalSavings = round2(shares.reduce((s, x) => s + x.savings, 0))

  // Score de afinidad de ruta: cercanía promedio de orígenes y destinos al líder
  const avgOriginDist =
    members.slice(1).reduce((s, m) => s + haversineDistance(lead.origin, m.origin), 0) /
    Math.max(1, members.length - 1)
  const avgDestDist =
    members.slice(1).reduce((s, m) => s + haversineDistance(lead.destination, m.destination), 0) /
    Math.max(1, members.length - 1)
  const proximity =
    1 - (avgOriginDist / CONSOLIDATION.originRadiusKm + avgDestDist / CONSOLIDATION.destRadiusKm) / 2
  const routeMatchScore = Math.max(0, Math.min(1, Math.round(proximity * 1000) / 1000))

  return {
    leadRequestId: lead.id,
    memberRequestIds: members.map((m) => m.id),
    routeMatchScore,
    consolidatedPrice,
    totalIndividual,
    totalSavings,
    shares,
  }
}

/**
 * Detecta grupos de consolidación: solicitudes con orígenes y destinos cercanos
 * (radios configurables), dentro de una ventana de fechas y bajo un peso máximo.
 * Greedy: cada solicitud entra como máximo en un grupo. Devuelve solo grupos ≥2.
 */
export function findConsolidationGroups(
  requests: ConsolidatableRequest[],
  opts?: { maxWeightKg?: number; originRadiusKm?: number; destRadiusKm?: number; dateWindowHours?: number },
): ConsolidationGroup[] {
  const maxWeight = opts?.maxWeightKg ?? CONSOLIDATION.maxGroupWeightKg
  const originR = opts?.originRadiusKm ?? CONSOLIDATION.originRadiusKm
  const destR = opts?.destRadiusKm ?? CONSOLIDATION.destRadiusKm
  const windowMs = (opts?.dateWindowHours ?? CONSOLIDATION.dateWindowHours) * 3600_000

  const sorted = [...requests].sort(
    (a, b) => new Date(a.requiredDate).getTime() - new Date(b.requiredDate).getTime(),
  )
  const used = new Set<string>()
  const groups: ConsolidationGroup[] = []

  for (const lead of sorted) {
    if (used.has(lead.id)) continue
    const members = [lead]
    let weight = lead.weightKg
    const leadTime = new Date(lead.requiredDate).getTime()

    for (const cand of sorted) {
      if (cand.id === lead.id || used.has(cand.id)) continue
      const originClose = haversineDistance(lead.origin, cand.origin) <= originR
      const destClose = haversineDistance(lead.destination, cand.destination) <= destR
      const dateClose = Math.abs(leadTime - new Date(cand.requiredDate).getTime()) <= windowMs
      if (originClose && destClose && dateClose && weight + cand.weightKg <= maxWeight) {
        members.push(cand)
        weight += cand.weightKg
      }
    }

    if (members.length >= 2) {
      members.forEach((m) => used.add(m.id))
      groups.push(buildGroup(members))
    }
  }

  // Mejores oportunidades primero (mayor ahorro total)
  return groups.sort((a, b) => b.totalSavings - a.totalSavings)
}
