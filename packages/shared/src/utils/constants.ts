import type { CargoType } from '../types/domain.ts'

// Tarifa base por tipo de carga (S/ por km·tonelada)
export const CARGO_RATE: Record<CargoType, number> = {
  general: 0.85,
  fragile: 1.20,
  refrigerated: 1.80,
  hazardous: 2.50,
  oversized: 1.60,
  livestock: 1.40,
}

// Surcharge de combustible sobre el costo base
export const FUEL_SURCHARGE_RATE = 0.15

// Tarifa de manipulación (S/)
export const HANDLING_FEE_LIGHT = 20   // < 1000 kg
export const HANDLING_FEE_HEAVY = 50   // >= 1000 kg

// Score Bayesiano: prior del sistema y mínimo de reviews para confiar en el score
export const BAYESIAN_PRIOR = 3.5
export const BAYESIAN_MIN_REVIEWS = 10

// Pesos para el score de reputación compuesto
export const REPUTATION_WEIGHTS = {
  punctuality: 0.40,
  completion: 0.35,
  rating: 0.25,
} as const

// Tabla de peajes aproximados (S/) por tramo del corredor Lima–Sierra Sur
// Se aplica el peaje si la ruta intersecta la zona del tramo
export const TOLL_TABLE: Array<{ name: string; cost: number; zone: string }> = [
  { name: 'Casapalca',   cost: 18, zone: 'Lima-Junín' },
  { name: 'La Oroya',    cost: 8,  zone: 'Junín' },
  { name: 'Huancayo',    cost: 6,  zone: 'Junín-Huancavelica' },
  { name: 'Abancay',     cost: 12, zone: 'Apurímac' },
  { name: 'Sicuani',     cost: 8,  zone: 'Cusco-Puno' },
  { name: 'Juliaca',     cost: 6,  zone: 'Puno' },
]

export const CURRENCY = 'PEN'
export const CURRENCY_SYMBOL = 'S/'
