import { describe, it, expect } from 'vitest'
import { SHIPMENT_FLOW, nextShipmentStatus, shipmentFlowIndex } from './status.ts'

describe('SHIPMENT_FLOW', () => {
  it('tiene los 4 pasos operativos en orden', () => {
    expect(SHIPMENT_FLOW).toEqual(['pending', 'picked_up', 'in_transit', 'delivered'])
  })
})

describe('nextShipmentStatus', () => {
  it('avanza por el flujo lineal', () => {
    expect(nextShipmentStatus('pending')).toBe('picked_up')
    expect(nextShipmentStatus('picked_up')).toBe('in_transit')
    expect(nextShipmentStatus('in_transit')).toBe('delivered')
  })

  it('devuelve null al final o fuera del flujo', () => {
    expect(nextShipmentStatus('delivered')).toBeNull()
    expect(nextShipmentStatus('open')).toBeNull()
    expect(nextShipmentStatus('issue')).toBeNull()
  })
})

describe('shipmentFlowIndex', () => {
  it('ubica el estado dentro del flujo', () => {
    expect(shipmentFlowIndex('pending')).toBe(0)
    expect(shipmentFlowIndex('delivered')).toBe(3)
    expect(shipmentFlowIndex('open')).toBe(-1)
  })
})
