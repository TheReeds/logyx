import { describe, it, expect } from 'vitest'
import { isValidRucChecksum, rucKind } from './ruc.ts'

describe('isValidRucChecksum', () => {
  it('acepta RUCs reales válidos', () => {
    expect(isValidRucChecksum('20131312955')).toBe(true) // SUNAT
    expect(isValidRucChecksum('20100070970')).toBe(true) // empresa real
  })

  it('rechaza dígito verificador incorrecto', () => {
    expect(isValidRucChecksum('20131312956')).toBe(false)
    expect(isValidRucChecksum('20100070971')).toBe(false)
  })

  it('rechaza formatos inválidos', () => {
    expect(isValidRucChecksum('123')).toBe(false)
    expect(isValidRucChecksum('2013131295')).toBe(false) // 10 dígitos
    expect(isValidRucChecksum('2013131295a')).toBe(false)
    expect(isValidRucChecksum('')).toBe(false)
  })
})

describe('rucKind', () => {
  it('clasifica por prefijo', () => {
    expect(rucKind('20131312955')).toBe('empresa')
    expect(rucKind('10458973215')).toBe('natural')
    expect(rucKind('15131312955')).toBe('otro')
    expect(rucKind('abc')).toBe('invalido')
  })
})
