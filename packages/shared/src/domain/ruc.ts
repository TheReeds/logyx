// Validación del RUC peruano (SUNAT) por dígito verificador — algoritmo Módulo 11.
// El RUC tiene 11 dígitos: los 2 primeros indican el tipo de contribuyente
// (10 = persona natural, 20 = persona jurídica/empresa, 15/17 otros) y el
// último es el dígito de control.

const WEIGHTS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2] as const

/** Valida el formato (11 dígitos) y el dígito verificador del RUC. */
export function isValidRucChecksum(ruc: string): boolean {
  if (!/^\d{11}$/.test(ruc)) return false

  const digits = ruc.split('').map(Number)
  const sum = WEIGHTS.reduce((acc, w, i) => acc + w * digits[i]!, 0)
  const remainder = sum % 11
  let check = 11 - remainder
  if (check === 10) check = 0
  if (check === 11) check = 1

  return check === digits[10]
}

export type RucKind = 'natural' | 'empresa' | 'otro' | 'invalido'

/** Tipo de contribuyente según el prefijo del RUC. */
export function rucKind(ruc: string): RucKind {
  if (!/^\d{11}$/.test(ruc)) return 'invalido'
  const prefix = ruc.slice(0, 2)
  if (prefix === '10') return 'natural'
  if (prefix === '20') return 'empresa'
  return 'otro'
}
