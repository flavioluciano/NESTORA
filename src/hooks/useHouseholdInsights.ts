import { useMemo } from 'react'
import { buildHouseholdInsights } from '@/lib/householdInsights'
import { useNestoraStore } from '@/store/useNestoraStore'

export function useHouseholdInsights() {
  const accounts = useNestoraStore((s) => s.accounts)
  const transactions = useNestoraStore((s) => s.transactions)
  const documents = useNestoraStore((s) => s.documents)
  const subscriptions = useNestoraStore((s) => s.subscriptions)
  const goals = useNestoraStore((s) => s.goals)
  const insights = useNestoraStore((s) => s.insights)

  return useMemo(
    () =>
      buildHouseholdInsights({
        accounts,
        transactions,
        documents,
        subscriptions,
        goals,
        insights,
      }),
    [accounts, transactions, documents, subscriptions, goals, insights]
  )
}
