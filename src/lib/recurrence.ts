import { APP_TODAY, addDays } from '@/lib/cashClosing'
import type { RecurrenceFrequency, RecurringExpense, Transaction } from '@/types'

export const RECURRENCE_HORIZON_DAYS = 90

function parseUtc(dateStr: string): Date {
  return new Date(`${dateStr.slice(0, 10)}T12:00:00Z`)
}

function toIso(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function addMonthsClamped(dateStr: string, months: number): string {
  const date = parseUtc(dateStr)
  const day = date.getUTCDate()
  const target = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1, 12, 0, 0))
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(day, lastDay))
  return toIso(target)
}

export function nextOccurrence(dateStr: string, frequency: RecurrenceFrequency, startDate = dateStr): string {
  const dates = occurrenceDates({ startDate, frequency, endDate: addDays(dateStr, RECURRENCE_HORIZON_DAYS + 40) })
  return dates.find((d) => d > dateStr) || occurrenceAt(startDate, frequency, dates.length)
}

function occurrenceAt(startDate: string, frequency: RecurrenceFrequency, index: number): string {
  if (frequency === 'weekly') return addDays(startDate, index * 7)
  if (frequency === 'biweekly') return addDays(startDate, index * 14)
  if (frequency === 'monthly') return addMonthsClamped(startDate, index)
  if (frequency === 'quarterly') return addMonthsClamped(startDate, index * 3)
  if (frequency === 'semiannual') return addMonthsClamped(startDate, index * 6)
  return addMonthsClamped(startDate, index * 12)
}

export function occurrenceDates(
  rule: Pick<RecurringExpense, 'startDate' | 'endDate' | 'frequency' | 'totalInstallments'>,
  until = addDays(APP_TODAY, RECURRENCE_HORIZON_DAYS)
): string[] {
  const dates: string[] = []
  const finite = typeof rule.totalInstallments === 'number' && rule.totalInstallments > 0
  const last = finite
    ? rule.endDate || '9999-12-31'
    : rule.endDate && rule.endDate < until
      ? rule.endDate
      : until
  const max = finite ? rule.totalInstallments! : 500
  let index = 0
  while (index < max) {
    const cursor = occurrenceAt(rule.startDate, rule.frequency, index)
    if (cursor > last) break
    dates.push(cursor)
    index += 1
  }
  if (!finite && (!rule.endDate || rule.endDate >= APP_TODAY)) {
    const next = occurrenceAt(rule.startDate, rule.frequency, index)
    if (next > last && (!rule.endDate || next <= rule.endDate) && !dates.includes(next)) {
      dates.push(next)
    }
  }
  return dates
}

export function installmentForDate(
  rule: Pick<RecurringExpense, 'startDate' | 'endDate' | 'frequency' | 'totalInstallments'>,
  date: string
): { current: number; total: number } | undefined {
  if (!rule.totalInstallments) return undefined
  const dates = occurrenceDates(rule)
  const current = dates.indexOf(date) + 1
  if (current <= 0) return undefined
  return { current, total: rule.totalInstallments }
}

export function statusForOccurrence(date: string, today = APP_TODAY): Transaction['status'] {
  if (date > today) return 'scheduled'
  if (date === today) return 'pending'
  return 'paid'
}

export function findExistingOccurrence(
  transactions: Transaction[],
  rule: RecurringExpense,
  date: string
): Transaction | undefined {
  return transactions.find(
    (tx) =>
      (tx.recurringExpenseId === rule.id && tx.date === date) ||
      (!tx.recurringExpenseId &&
        tx.type === 'expense' &&
        tx.description === rule.description &&
        tx.date === date &&
        tx.amount === rule.amount &&
        tx.accountId === rule.accountId)
  )
}
