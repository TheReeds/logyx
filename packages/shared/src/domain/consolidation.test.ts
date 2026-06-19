import { describe, it, expect } from 'vitest'
import { findConsolidationGroups, type ConsolidatableRequest } from './consolidation.ts'

const lima = { lat: -12.0464, lng: -77.0428 }
const limaNear = { lat: -12.05, lng: -77.05 } // ~3 km
const arequipa = { lat: -16.409, lng: -71.5375 }
const arequipaNear = { lat: -16.42, lng: -71.54 } // ~1-2 km
const cusco = { lat: -13.532, lng: -71.9675 }

function req(over: Partial<ConsolidatableRequest> & { id: string }): ConsolidatableRequest {
  return {
    requesterOrgId: 'org-' + over.id,
    origin: lima,
    destination: arequipa,
    weightKg: 1000,
    cargoType: 'general',
    requiredDate: '2026-06-20T08:00:00Z',
    costEstimate: null,
    ...over,
  }
}

describe('findConsolidationGroups', () => {
  it('agrupa dos solicitudes con ruta y fecha compatibles', () => {
    const groups = findConsolidationGroups([
      req({ id: 'a' }),
      req({ id: 'b', origin: limaNear, destination: arequipaNear }),
    ])
    expect(groups).toHaveLength(1)
    expect(groups[0]!.memberRequestIds.sort()).toEqual(['a', 'b'])
    expect(groups[0]!.shares).toHaveLength(2)
  })

  it('no agrupa si los destinos están lejos', () => {
    const groups = findConsolidationGroups([
      req({ id: 'a', destination: arequipa }),
      req({ id: 'b', destination: cusco }),
    ])
    expect(groups).toHaveLength(0)
  })

  it('no agrupa fuera de la ventana de fechas', () => {
    const groups = findConsolidationGroups([
      req({ id: 'a', requiredDate: '2026-06-20T08:00:00Z' }),
      req({ id: 'b', origin: limaNear, destination: arequipaNear, requiredDate: '2026-06-25T08:00:00Z' }),
    ])
    expect(groups).toHaveLength(0)
  })

  it('respeta el peso máximo del grupo', () => {
    const groups = findConsolidationGroups(
      [
        req({ id: 'a', weightKg: 1000 }),
        req({ id: 'b', origin: limaNear, destination: arequipaNear, weightKg: 1000 }),
      ],
      { maxWeightKg: 1500 },
    )
    expect(groups).toHaveLength(0)
  })

  it('genera ahorro: la suma de cuotas no supera la suma individual', () => {
    const groups = findConsolidationGroups([
      req({ id: 'a', weightKg: 2000 }),
      req({ id: 'b', origin: limaNear, destination: arequipaNear, weightKg: 3000 }),
    ])
    const g = groups[0]!
    expect(g.totalSavings).toBeGreaterThan(0)
    const sumShares = g.shares.reduce((s, x) => s + x.consolidatedShare, 0)
    expect(sumShares).toBeLessThanOrEqual(g.totalIndividual)
    expect(g.routeMatchScore).toBeGreaterThan(0)
    expect(g.routeMatchScore).toBeLessThanOrEqual(1)
  })

  it('cada solicitud entra en un solo grupo', () => {
    const groups = findConsolidationGroups([
      req({ id: 'a' }),
      req({ id: 'b', origin: limaNear, destination: arequipaNear }),
      req({ id: 'c', origin: limaNear, destination: arequipaNear }),
    ])
    const allMembers = groups.flatMap((g) => g.memberRequestIds)
    expect(new Set(allMembers).size).toBe(allMembers.length)
  })
})
