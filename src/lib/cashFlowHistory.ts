import { APP_TODAY } from '@/lib/cashClosing'
import { convertCurrency } from '@/lib/currency'
import type { Currency, Transaction } from '@/types'

export function buildCashFlowHistory(
  transactions: Transaction[],
  primary: Currency,
  months = 6
) {
  const [year, month] = APP_TODAY.slice(0, 7).split('-').map(Number)
  const items: Array<{ month: string; income: number; expense: number; savings: number; netWorth: number }> = []

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(year, month - 1 - offset, 1))
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
    const monthTx = transactions.filter((tx) => tx.date.startsWith(key) && tx.status === 'paid' && tx.type !== 'transfer')
    const income = monthTx
      .filter((tx) => tx.type === 'income')
      .reduce((sum, tx) => sum + convertCurrency(tx.amount, tx.currency, primary), 0)
    const expense = monthTx
      .filter((tx) => tx.type === 'expense')
      .reduce((sum, tx) => sum + convertCurrency(tx.amount, tx.currency, primary), 0)
    items.push({
      month: key,
      income: Math.round(income),
      expense: Math.round(expense),
      savings: Math.round(income - expense),
      netWorth: 0,
    })
  }

  return items
}
