import { CURRENCY_SYMBOL } from './constants.ts'

export function formatCurrency(amount: number): string {
  return `${CURRENCY_SYMBOL} ${amount.toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatDistance(km: number): string {
  return km >= 1
    ? `${km.toLocaleString('es-PE', { maximumFractionDigits: 1 })} km`
    : `${Math.round(km * 1000)} m`
}

export function formatWeight(kg: number): string {
  return kg >= 1000
    ? `${(kg / 1000).toLocaleString('es-PE', { maximumFractionDigits: 2 })} t`
    : `${kg.toLocaleString('es-PE')} kg`
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatRating(value: number): string {
  return value.toFixed(1)
}
