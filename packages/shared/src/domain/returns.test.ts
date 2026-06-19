import { describe, it, expect } from 'vitest'
import { findReturnLoads, type CarrierLeg, type OpenLoad } from './returns.ts'

const lima = { lat: -12.0464, lng: -77.0428 }
const arequipa = { lat: -16.409, lng: -71.5375 }
const arequipaNear = { lat: -16.42, lng: -71.54 }
const cusco = { lat: -13.532, lng: -71.9675 }

const leg: CarrierLeg = { shipmentId: 's1', origin: lima, destination: arequipa }

function load(over: Partial<OpenLoad> & { requestId: string }): OpenLoad {
  return { origin: arequipaNear, destination: lima, weightKg: 1000, costEstimate: null, ...over }
}

describe('findReturnLoads', () => {
  it('sugiere una carga que sale cerca del destino del tramo', () => {
    const s = findReturnLoads([leg], [load({ requestId: 'r1' })])
    expect(s).toHaveLength(1)
    expect(s[0]!.requestId).toBe('r1')
    expect(s[0]!.fromShipmentId).toBe('s1')
    expect(s[0]!.pickupDistanceKm).toBeLessThan(75)
  })

  it('marca backhaul cuando la carga regresa hacia el origen del tramo', () => {
    const s = findReturnLoads([leg], [load({ requestId: 'r1', destination: lima })])
    expect(s[0]!.isBackhaul).toBe(true)
  })

  it('no marca backhaul si la carga no vuelve hacia el origen', () => {
    const s = findReturnLoads([leg], [load({ requestId: 'r1', destination: cusco })])
    expect(s[0]!.isBackhaul).toBe(false)
  })

  it('descarta cargas cuyo recojo está lejos del destino del tramo', () => {
    const s = findReturnLoads([leg], [load({ requestId: 'r1', origin: cusco })])
    expect(s).toHaveLength(0)
  })

  it('rankea por score (backhaul cercano primero)', () => {
    const s = findReturnLoads([leg], [
      load({ requestId: 'lejos', origin: { lat: -16.0, lng: -71.9 }, destination: cusco }),
      load({ requestId: 'ideal', origin: arequipaNear, destination: lima }),
    ])
    expect(s[0]!.requestId).toBe('ideal')
  })
})
