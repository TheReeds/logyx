import { BAYESIAN_MIN_REVIEWS, BAYESIAN_PRIOR, REPUTATION_WEIGHTS } from '../utils/constants.ts'

export interface ReputationInput {
  punctuality: number  // 1–5
  completion: number   // 1–5 (did they complete without incidents?)
  rating: number       // 1–5 (subjective client rating)
}

export function compositeScore(input: ReputationInput): number {
  return (
    input.punctuality * REPUTATION_WEIGHTS.punctuality +
    input.completion * REPUTATION_WEIGHTS.completion +
    input.rating * REPUTATION_WEIGHTS.rating
  )
}

// Score por review tal como lo calcula la BD: no hay columna 'completion', el
// rating subjetivo cubre completion+rating (mismos pesos sumados → 0.60).
export function reviewScore(review: { punctuality: number; rating: number }): number {
  return review.punctuality * REPUTATION_WEIGHTS.punctuality +
    review.rating * (REPUTATION_WEIGHTS.completion + REPUTATION_WEIGHTS.rating)
}

// Promedio Bayesiano recalculado desde todas las reviews: estable e idempotente.
// Mientras crece el número de reviews converge al promedio real; con pocas, se
// mantiene cerca del prior del sistema para evitar inflación.
export function bayesianRating(scores: number[]): number {
  const sum = scores.reduce((acc, s) => acc + s, 0)
  return (
    (BAYESIAN_MIN_REVIEWS * BAYESIAN_PRIOR + sum) /
    (BAYESIAN_MIN_REVIEWS + scores.length)
  )
}

export function ratingLabel(score: number): string {
  if (score >= 4.5) return 'Excelente'
  if (score >= 3.5) return 'Bueno'
  if (score >= 2.5) return 'Regular'
  return 'Bajo'
}
