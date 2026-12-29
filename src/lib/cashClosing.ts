import { convertCurrency } from '@/lib/currency'
import type { Currency, FinancialAccount, Transaction } from '@/types'

export const APP_TODAY = '2026-12-28'

export type CashClosingKind = 'weekly' | 'monthly'

export interface CashPeriod {
  id: string
  kind: CashClosingKind
  start: string
  end: string
  weekNumber?: number
}

export interface CashPeriodSummary {
  income: number
  expenses: number
  transfers: number
  net: number
  openingCash: number
  closingCash: number
  paidExpenses: number
  pendingExpenses: number
  unreconciledCount: number
  transactionCount: number
  spendingByCategory: Record<string, number>
  transactions: Transaction[]
}

function parseUtc(dateStr: string): Date {
  return new Date(`${dateStr.slice(0, 10)}T12:00:00Z`)
}

export function addDays(dateStr: string, days: number): string {
  const date = parseUtc(dateStr)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function startOfWeekMonday(dateStr: string): string {
  const date = parseUtc(dateStr)
  const day = date.getUTCDay()
  const diff = day === 0 ? 6 : day - 1
  date.setUTCDate(date.getUTCDate() - diff)
  return date.toISOString().slice(0, 10)
}

export function isoWeekNumber(dateStr: string): number {
  const date = parseUtc(dateStr)
  const day = date.getUTCDay() || 7
  date.setUTCDate(date.getUTCDate() + 4 - day)
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1))
  return Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
}

export function monthBounds(period: string): { start: string; end: string } {
  const [year, month] = period.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return {
    start: `${period}-01`,
    end: `${period}-${String(lastDay).padStart(2, '0')}`,
  }
}

export function previousMonth(period: string): string {
  const [year, month] = period.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 2, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

export function weeklyPeriodId(weekStart: string): string {
  return `weekly:${weekStart}`
}

export function monthlyPeriodId(period: string): string {
  return `monthly:${period}`
}

export function weeksOverlappingMonth(period: string): CashPeriod[] {
  const { start: monthStart, end: monthEnd } = monthBounds(period)
  const weeks: CashPeriod[] = []
  let start = startOfWeekMonday(monthStart)
  while (start <= monthEnd) {
    weeks.push({
      id: weeklyPeriodId(start),
      kind: 'weekly',
      start,
      end: addDays(start, 6),
      weekNumber: isoWeekNumber(start),
    })
    start = addDays(start, 7)
  }
  return weeks
}

export function monthlyCashPeriod(period: string): CashPeriod {
  const { start, end } = monthBounds(period)
  return {
    id: monthlyPeriodId(period),
    kind: 'monthly',
    start,
    end,
  }
}

export function monthlyPeriodsFor(activePeriod: string): CashPeriod[] {
  return [monthlyCashPeriod(previousMonth(activePeriod)), monthlyCashPeriod(activePeriod)]
}

export function periodStatus(
  period: CashPeriod,
  closedIds: Set<string>,
  today = APP_TODAY
): 'closed' | 'in_progress' | 'ready' | 'upcoming' {
  if (closedIds.has(period.id)) return 'closed'
  if (period.start > today) return 'upcoming'
  if (period.end >= today) return 'in_progress'
  return 'ready'
}

function isLiquid(account: FinancialAccount | undefined): boolean {
  return !!account && (account.type === 'checking' || account.type === 'savings' || account.type === 'cash')
}

function cashImpact(
  tx: Transaction,
  accountsById: Map<string, FinancialAccount>,
  primary: Currency
): number {
  const amount = convertCurrency(tx.amount, tx.currency, primary)
  const from = accountsById.get(tx.accountId)
  const to = tx.toAccountId ? accountsById.get(tx.toAccountId) : undefined

  if (tx.type === 'income') return isLiquid(from) ? amount : 0
  if (tx.type === 'expense') return isLiquid(from) ? -amount : 0

  const fromLiquid = isLiquid(from)
  const toLiquid = isLiquid(to)
  if (fromLiquid && !toLiquid) return -amount
  if (!fromLiquid && toLiquid) return amount
  return 0
}

export function summarizeCashPeriod(
  period: CashPeriod,
  transactions: Transaction[],
  accounts: FinancialAccount[],
  primary: Currency
): CashPeriodSummary {
  const accountsById = new Map(accounts.map((a) => [a.id, a]))
  const inPeriod = transactions
    .filter((tx) => tx.date >= period.start && tx.date <= period.end)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))

  const income = inPeriod
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + convertCurrency(t.amount, t.currency, primary), 0)

  const expenses = inPeriod
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + convertCurrency(t.amount, t.currency, primary), 0)

  const transfers = inPeriod
    .filter((t) => t.type === 'transfer')
    .reduce((sum, t) => sum + convertCurrency(t.amount, t.currency, primary), 0)

  const paidExpenses = inPeriod
    .filter((t) => t.type === 'expense' && t.status === 'paid')
    .reduce((sum, t) => sum + convertCurrency(t.amount, t.currency, primary), 0)

  const pendingExpenses = inPeriod
    .filter((t) => t.type === 'expense' && t.status !== 'paid')
    .reduce((sum, t) => sum + convertCurrency(t.amount, t.currency, primary), 0)

  const spendingByCategory = inPeriod
    .filter((t) => t.type === 'expense')
    .reduce<Record<string, number>>((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + convertCurrency(t.amount, t.currency, primary)
      return acc
    }, {})

  const currentCash = accounts
    .filter((a) => isLiquid(a))
    .reduce((sum, a) => sum + convertCurrency(a.balance, a.currency, primary), 0)

  const afterPeriod = transactions.filter((t) => t.date > period.end)
  const duringAndAfter = transactions.filter((t) => t.date >= period.start)
  const cashAfterPeriod = afterPeriod.reduce((sum, t) => sum + cashImpact(t, accountsById, primary), 0)
  const cashFromStart = duringAndAfter.reduce((sum, t) => sum + cashImpact(t, accountsById, primary), 0)

  const closingCash = currentCash - cashAfterPeriod
  const openingCash = currentCash - cashFromStart

  return {
    income,
    expenses,
    transfers,
    net: income - expenses,
    openingCash,
    closingCash,
    paidExpenses,
    pendingExpenses,
    unreconciledCount: inPeriod.filter((t) => !t.reconciled).length,
    transactionCount: inPeriod.length,
    spendingByCategory,
    transactions: inPeriod,
  }
}
