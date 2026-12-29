import type { Language } from '@/types'

export function formatDate(
  dateStr: string,
  locale: Language,
  timezone: string,
  style: 'short' | 'medium' | 'long' | 'monthYear' | 'dayMonth' = 'medium'
): string {
  const date = dateStr.length === 10 ? new Date(`${dateStr}T12:00:00Z`) : new Date(dateStr)
  if (Number.isNaN(date.getTime())) return dateStr

  const opts: Intl.DateTimeFormatOptions = { timeZone: timezone }
  if (style === 'short') {
    opts.day = '2-digit'
    opts.month = '2-digit'
    opts.year = 'numeric'
  } else if (style === 'medium') {
    opts.day = '2-digit'
    opts.month = 'short'
    opts.year = 'numeric'
  } else if (style === 'long') {
    opts.day = 'numeric'
    opts.month = 'long'
    opts.year = 'numeric'
  } else if (style === 'monthYear') {
    opts.month = 'long'
    opts.year = 'numeric'
  } else if (style === 'dayMonth') {
    opts.day = '2-digit'
    opts.month = 'short'
  }

  try {
    return new Intl.DateTimeFormat(locale, opts).format(date)
  } catch {
    return new Intl.DateTimeFormat(locale, { ...opts, timeZone: 'UTC' }).format(date)
  }
}

export function formatPeriodLabel(period: string, locale: Language, timezone: string): string {
  const [year, month] = period.split('-').map(Number)
  if (!year || !month) return period
  const date = new Date(Date.UTC(year, month - 1, 15, 12, 0, 0))
  const label = formatDate(date.toISOString(), locale, timezone, 'monthYear')
  return label.charAt(0).toUpperCase() + label.slice(1)
}

export function formatFileSize(sizeKB: number, locale: Language): string {
  if (sizeKB < 1024) {
    return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(sizeKB)} KB`
  }
  return `${new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(sizeKB / 1024)} MB`
}

export function daysUntil(dateStr: string): number {
  const target = new Date(`${dateStr.slice(0, 10)}T12:00:00Z`).getTime()
  const now = new Date('2026-12-28T12:00:00Z').getTime()
  return Math.round((target - now) / (1000 * 60 * 60 * 24))
}

export function formatRelativeTime(isoStr: string, locale: Language): string {
  const target = new Date(isoStr).getTime()
  const now = new Date('2026-12-28T22:22:00Z').getTime()
  const diffMin = Math.round((target - now) / (1000 * 60))
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  if (Math.abs(diffMin) < 60) return rtf.format(diffMin, 'minute')
  const diffHours = Math.round(diffMin / 60)
  if (Math.abs(diffHours) < 24) return rtf.format(diffHours, 'hour')
  const diffDays = Math.round(diffHours / 24)
  return rtf.format(diffDays, 'day')
}
