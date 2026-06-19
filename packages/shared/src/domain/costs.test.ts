import { describe, it, expect } from 'vitest'
import { haversineDistance, estimateTolls, calculateBaseCost, calculateCost } from './costs.ts'
import type { GeoPoint } from '../types/domain.ts'

// Puntos sobre el ecuador: la distancia haversine es ~111.19 km por grado de
// longitud, lo que permite construir distancias conocidas de forma fiable.
const eq = (lng: number): GeoPoint => ({ lat: 0, lng })

describe('haversineDistance', () => {
  it('es 0 entre el mismo punto', () => {
    expect(haversineDistance(eq(0), eq(0))).toBe(0)
  })

  it('es simétrica', () => {
    const a = { lat: -12.05, lng: -77.04 }
    const b = { lat: -15.5, lng: -70.13 }
    expect(haversineDistance(a, b)).toBeCloseTo(haversineDistance(b, a), 6)
  })

  it('~111 km por grado de longitud en el ecuador', () => {
    expect(haversineDistance(eq(0), eq(1))).toBeCloseTo(111.19, 0)
    expect(haversineDistance(eq(0), eq(2))).toBeCloseTo(222.39, 0)
  })
})

describe('estimateTolls', () => {
  it('sin peajes para distancias cortas (<100 km)', () => {
    expect(estimateTolls(eq(0), eq(0.5))).toBe(0) // ~55 km
  })

  it('escala por tramos de distancia', () => {
    expect(estimateTolls(eq(0), eq(2))).toBe(18) // ~222 km
    expect(estimateTolls(eq(0), eq(4))).toBe(26) // ~445 km → 18+8
    expect(estimateTolls(eq(0), eq(6))).toBe(32) // ~667 km → 18+8+6
  })

  it('suma todos los peajes para rutas largas (>=800 km)', () => {
    expect(estimateTolls(eq(0), eq(9))).toBe(58) // ~1000 km → 18+8+6+12+8+6
  })
})

describe('calculateBaseCost', () => {
  it('distancia × toneladas × tarifa del tipo de carga', () => {
    expect(calculateBaseCost(100, 1000, 'general')).toBeCloseTo(85, 5) // 100·1·0.85
    expect(calculateBaseCost(100, 2000, 'refrigerated')).toBeCloseTo(360, 5) // 100·2·1.80
  })
})

describe('calculateCost', () => {
  it('arma el desglose completo y coherente', () => {
    const r = calculateCost(eq(0), eq(2), 1000, 'general')
    expect(r.distanceKm).toBeCloseTo(222.4, 1)
    expect(r.tollEstimate).toBe(18)
    expect(r.handlingFee).toBe(50) // peso >= 1000 kg
    expect(r.fuelSurcharge).toBeCloseTo(r.baseCost * 0.15, 2)
    expect(r.totalEstimate).toBeCloseTo(
      r.baseCost + r.tollEstimate + r.fuelSurcharge + r.handlingFee,
      2,
    )
  })

  it('aplica tarifa de manipulación ligera para cargas <1000 kg', () => {
    const r = calculateCost(eq(0), eq(2), 500, 'general')
    expect(r.handlingFee).toBe(20)
  })

  it('usa la distancia real (override) en vez de haversine cuando se provee', () => {
    const haversine = calculateCost(eq(0), eq(2), 1000, 'general')
    const real = calculateCost(eq(0), eq(2), 1000, 'general', 300)
    expect(real.distanceKm).toBe(300)
    // mayor distancia real ⇒ mayor costo base que la estimación en línea recta
    expect(real.baseCost).toBeGreaterThan(haversine.baseCost)
  })

  it('ignora override no positivo y cae a haversine', () => {
    const r = calculateCost(eq(0), eq(2), 1000, 'general', 0)
    expect(r.distanceKm).toBeCloseTo(222.4, 1)
  })
})
