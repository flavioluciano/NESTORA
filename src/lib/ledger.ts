import type { FinancialAccount, Transaction } from '@/types'

export function transactionWasApplied(tx: Transaction): boolean {
  if (typeof tx.balanceApplied === 'boolean') return tx.balanceApplied
  return !tx.recurringExpenseId
}

export function shouldApplyBalance(status: Transaction['status']): boolean {
  return status === 'paid'
}

export function applyTransactionToAccounts(
  accounts: FinancialAccount[],
  tx: Pick<Transaction, 'accountId' | 'toAccountId' | 'type' | 'amount'>,
  direction: 1 | -1
): FinancialAccount[] {
  return accounts.map((acc) => {
    if (acc.id === tx.accountId) {
      const signed = tx.type === 'income' ? tx.amount : -tx.amount
      return { ...acc, balance: Number((acc.balance + signed * direction).toFixed(2)) }
    }
    if (tx.type === 'transfer' && tx.toAccountId && acc.id === tx.toAccountId) {
      return { ...acc, balance: Number((acc.balance + tx.amount * direction).toFixed(2)) }
    }
    return acc
  })
}
