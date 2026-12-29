import type { Currency, Language } from '@/types'

/**
 * Clearly labelled mock exchange rates for consolidated reporting only.
 * Original monetary values and currency codes are ALWAYS preserved.
 */
export const MOCK_EXCHANGE_RATES: Record<Currency, Record<Currency, number>> = {
  EUR: { EUR: 1, BRL: 6.18 },
  BRL: { EUR: 1 / 6.18, BRL: 1 },
}

export const MOCK_RATE_META = {
  eurToBrl: 6.18,
  asOf: '2026-12-28',
  isSimulated: true,
}

export function convertCurrency(amount: number, from: Currency, to: Currency): number {
  if (from === to) return amount
  const rate = MOCK_EXCHANGE_RATES[from]?.[to] ?? 1
  return amount * rate
}

export function getExchangeRateLabel(from: Currency, to: Currency, locale: Language): string {
  if (from === to) return ''
  const rate = MOCK_EXCHANGE_RATES[from][to]
  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: from === 'EUR' ? 2 : 4,
    maximumFractionDigits: from === 'EUR' ? 2 : 4,
  }).format(rate)
  return `1 ${from} = ${formatted} ${to}`
}

export function formatMoney(
  amount: number,
  currency: Currency,
  locale: Language,
  options?: { compact?: boolean; decimals?: number; signed?: boolean }
): string {
  const decimals = options?.decimals ?? (options?.compact ? 1 : 2)
  const formatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    notation: options?.compact ? 'compact' : 'standard',
    minimumFractionDigits: options?.compact ? 0 : decimals,
    maximumFractionDigits: decimals,
    signDisplay: options?.signed ? 'exceptZero' : 'auto',
  })
  return formatter.format(amount)
}

export function formatPercent(value: number, locale: Language, decimals = 1): string {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value / 100)
}

export function formatNumber(value: number, locale: Language, decimals = 0): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}
