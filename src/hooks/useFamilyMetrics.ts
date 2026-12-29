import { useMemo } from 'react'
import { useNestoraStore } from '@/store/useNestoraStore'
import { convertCurrency } from '@/lib/currency'
import { daysUntil } from '@/lib/format'

export function useFamilyMetrics() {
  const settings = useNestoraStore((s) => s.settings)
  const accounts = useNestoraStore((s) => s.accounts)
  const assets = useNestoraStore((s) => s.assets)
  const debts = useNestoraStore((s) => s.debts)
  const transactions = useNestoraStore((s) => s.transactions)
  const documents = useNestoraStore((s) => s.documents)
  const goals = useNestoraStore((s) => s.goals)
  const subscriptions = useNestoraStore((s) => s.subscriptions)
  const primary = settings.primaryCurrency

  return useMemo(() => {
    const conv = (amount: number, from: 'EUR' | 'BRL') => convertCurrency(amount, from, primary)

    // Cash & investments in accounts (positive balances)
    const cashAccountsTotal = accounts
      .filter((a) => a.type === 'checking' || a.type === 'savings' || a.type === 'cash')
      .reduce((sum, a) => sum + conv(a.balance, a.currency), 0)

    const investmentAccountsTotal = accounts
      .filter((a) => a.type === 'investment')
      .reduce((sum, a) => sum + conv(a.balance, a.currency), 0)

    const creditCardOwed = accounts
      .filter((a) => a.type === 'credit_card' && a.balance < 0)
      .reduce((sum, a) => sum + conv(Math.abs(a.balance), a.currency), 0)

    // Physical assets (exclude duplicate investment asset already counted in investmentAccountsTotal)
    const tangibleAssetsTotal = assets
      .filter((a) => a.type !== 'investment')
      .reduce((sum, a) => sum + conv(a.currentValue, a.currency), 0)

    const totalAssets = cashAccountsTotal + investmentAccountsTotal + tangibleAssetsTotal

    const debtsTotal = debts.reduce((sum, d) => sum + conv(d.remainingBalance, d.currency), 0)
    const totalLiabilities = debtsTotal + creditCardOwed

    const netWorth = totalAssets - totalLiabilities

    const periodTxs = transactions.filter((t) => t.date.startsWith(settings.activePeriod))

    const monthlyIncome = periodTxs
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + conv(t.amount, t.currency), 0)

    const monthlyExpenses = periodTxs
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + conv(t.amount, t.currency), 0)

    const monthlyTransfers = periodTxs
      .filter((t) => t.type === 'transfer')
      .reduce((sum, t) => sum + conv(t.amount, t.currency), 0)

    const availableBalance = accounts
      .filter((a) => a.type === 'checking' || a.type === 'cash')
      .reduce((sum, a) => sum + conv(a.balance, a.currency), 0)

    const emergencyGoal = goals.find((g) => g.category === 'emergency')
    const emergencySavings = emergencyGoal
      ? conv(emergencyGoal.currentAmount, emergencyGoal.currency)
      : accounts.filter((a) => a.type === 'savings').reduce((s, a) => s + conv(a.balance, a.currency), 0)

    const emergencyMonths = monthlyExpenses > 0 ? emergencySavings / monthlyExpenses : 0

    // Savings rate
    const savingsRate = monthlyIncome > 0 ? Math.max(0, ((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100) : 0
    const debtToAssetRatio = totalAssets > 0 ? (totalLiabilities / totalAssets) * 100 : 0

    // Health score 0-100
    const score = Math.min(
      100,
      Math.round(
        Math.min(emergencyMonths / 6, 1) * 35 +
          Math.min(savingsRate / 30, 1) * 35 +
          Math.max(0, 1 - debtToAssetRatio / 70) * 30
      )
    )

    const spendingByCategory = periodTxs
      .filter((t) => t.type === 'expense')
      .reduce<Record<string, number>>((acc, t) => {
        acc[t.category] = (acc[t.category] || 0) + conv(t.amount, t.currency)
        return acc
      }, {})

    const expiringDocs = documents
      .filter((d) => d.expirationDate && daysUntil(d.expirationDate) <= 90)
      .sort((a, b) => (a.expirationDate! > b.expirationDate! ? 1 : -1))

    const monthlySubscriptions = subscriptions
      .filter((s) => s.status !== 'paused')
      .reduce((sum, s) => {
        const monthly = s.cycle === 'annual' ? s.amount / 12 : s.amount
        return sum + conv(monthly, s.currency)
      }, 0)

    return {
      primary,
      totalAssets,
      totalLiabilities,
      netWorth,
      cashAccountsTotal,
      investmentAccountsTotal,
      tangibleAssetsTotal,
      monthlyIncome,
      monthlyExpenses,
      monthlyTransfers,
      monthlySurplus: monthlyIncome - monthlyExpenses,
      availableBalance,
      emergencySavings,
      emergencyMonths,
      savingsRate,
      debtToAssetRatio,
      healthScore: score,
      spendingByCategory,
      expiringDocs,
      monthlySubscriptions,
    }
  }, [accounts, assets, debts, transactions, documents, goals, subscriptions, primary, settings.activePeriod])
}
