import { describe, it, expect } from 'vitest'
import { compositeScore, reviewScore, bayesianRating, ratingLabel } from './reputation.ts'

describe('compositeScore', () => {
  it('pondera puntualidad 0.40 / completion 0.35 / rating 0.25', () => {
    expect(compositeScore({ punctuality: 5, completion: 5, rating: 5 })).toBeCloseTo(5, 5)
    expect(compositeScore({ punctuality: 5, completion: 1, rating: 1 })).toBeCloseTo(2.6, 5)
  })
})

describe('reviewScore', () => {
  it('puntualidad 0.40 + rating 0.60 (sin columna completion)', () => {
    expect(reviewScore({ punctuality: 5, rating: 5 })).toBeCloseTo(5, 5)
    expect(reviewScore({ punctuality: 1, rating: 5 })).toBeCloseTo(3.4, 5)
  })
})

describe('bayesianRating', () => {
  it('sin reseñas devuelve el prior del sistema (3.5)', () => {
    expect(bayesianRating([])).toBeCloseTo(3.5, 5)
  })

  it('una sola reseña 5/5 queda anclada cerca del prior (≈3.64)', () => {
    // (10·3.5 + 5) / (10 + 1) — coincide con el trigger SQL update_org_rating
    expect(bayesianRating([5])).toBeCloseTo(3.64, 2)
  })

  it('converge al promedio real cuando hay muchas reseñas', () => {
    const scores = Array<number>(30).fill(5)
    expect(bayesianRating(scores)).toBeCloseTo(4.625, 3) // (35+150)/40
  })
})

describe('ratingLabel', () => {
  it('clasifica por umbrales', () => {
    expect(ratingLabel(4.5)).toBe('Excelente')
    expect(ratingLabel(4.49)).toBe('Bueno')
    expect(ratingLabel(3.5)).toBe('Bueno')
    expect(ratingLabel(2.5)).toBe('Regular')
    expect(ratingLabel(2)).toBe('Bajo')
  })
})
