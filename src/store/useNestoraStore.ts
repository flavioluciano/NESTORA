import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import i18n from '@/i18n'
import { generateId } from '@/lib/utils'
import { DEFAULT_DASHBOARD_WIDGETS } from '@/data/mockData'
import { createEmptyHouseholdSnapshot, EMPTY_FEATURE_FLAGS } from '@/lib/emptyHousehold'
import { buildHouseholdInsights } from '@/lib/householdInsights'
import { APP_TODAY } from '@/lib/cashClosing'
import { convertCurrency } from '@/lib/currency'
import { applyTransactionToAccounts, shouldApplyBalance, transactionWasApplied } from '@/lib/ledger'
import {
  findExistingOccurrence,
  installmentForDate,
  occurrenceDates,
  statusForOccurrence,
} from '@/lib/recurrence'
import {
  DEMO_STATEMENTS,
  matchStatementLines,
  pairTransferLines,
  parseBankStatement,
  statementFingerprint,
} from '@/lib/bankStatement'
import type {
  AppSettings,
  AssetItem,
  AuditLogEntry,
  BankConnection,
  BankProvider,
  Budget,
  CashClosing,
  CalendarEvent,
  DebtItem,
  DigitalLegacyItem,
  EmergencyChecklistItem,
  FamilyActivity,
  FamilyDocument,
  FamilyMember,
  FamilyTask,
  FinancialAccount,
  FinancialGoal,
  InboxItem,
  InsurancePolicy,
  IntelligenceInsight,
  InventoryItem,
  MaintenanceRecord,
  RecurringExpense,
  ShoppingItem,
  StatementLine,
  SubscriptionItem,
  SupportTicket,
  Transaction,
  TrustedContact,
  TwinScenario,
} from '@/types'

interface NestoraState {
  settings: AppSettings
  members: FamilyMember[]
  accounts: FinancialAccount[]
  transactions: Transaction[]
  budgets: Budget[]
  cashClosings: CashClosing[]
  recurringExpenses: RecurringExpense[]
  bankConnections: BankConnection[]
  statementLines: StatementLine[]
  subscriptions: SubscriptionItem[]
  debts: DebtItem[]
  goals: FinancialGoal[]
  documents: FamilyDocument[]
  assets: AssetItem[]
  insurances: InsurancePolicy[]
  inventory: InventoryItem[]
  maintenance: MaintenanceRecord[]
  events: CalendarEvent[]
  tasks: FamilyTask[]
  shopping: ShoppingItem[]
  inbox: InboxItem[]
  trustedContacts: TrustedContact[]
  emergencyChecklist: EmergencyChecklistItem[]
  legacyItems: DigitalLegacyItem[]
  activity: FamilyActivity[]
  insights: IntelligenceInsight[]
  twinScenarios: TwinScenario[]
  tickets: SupportTicket[]
  auditLogs: AuditLogEntry[]
  featureFlags: { key: string; label: string; enabled: boolean }[]

  // Settings actions
  updateSettings: (patch: Partial<AppSettings>) => void
  togglePrivacyMode: () => void
  toggleWidgetVisibility: (id: string) => void
  moveWidget: (id: string, direction: 'up' | 'down') => void
  resetWidgets: () => void

  // CRUD actions
  addTransaction: (tx: Omit<Transaction, 'id'>) => void
  updateTransaction: (id: string, patch: Partial<Transaction>) => void
  deleteTransaction: (id: string) => void
  toggleReconciled: (id: string) => void
  importDemoCsv: () => void
  addRecurringExpense: (rule: Omit<RecurringExpense, 'id' | 'status'> & { status?: RecurringExpense['status'] }) => void
  updateRecurringExpense: (id: string, patch: Partial<RecurringExpense>) => void
  updateRecurringExpenseStatus: (id: string, status: RecurringExpense['status']) => void
  deleteRecurringExpense: (id: string) => void
  generateRecurringExpenses: () => void

  addAccount: (acc: Omit<FinancialAccount, 'id'>) => void
  updateAccount: (id: string, patch: Partial<FinancialAccount>) => void
  deleteAccount: (id: string) => boolean
  addBudget: (budget: Omit<Budget, 'id'>) => void
  updateBudgetLimit: (id: string, limit: number) => void
  toggleBudgetRollover: (id: string) => void
  deleteBudget: (id: string) => void
  closeCashPeriod: (closing: Omit<CashClosing, 'closedAt'>) => void
  reopenCashPeriod: (id: string) => void
  importBankStatement: (provider: BankProvider, csv: string, sourceLabel: string) => number
  loadDemoBankStatement: (provider: BankProvider) => number
  previewBankIntelligence: () => void
  applyBankIntelligence: (start: string, end: string) => { matched: number; imported: number; transfers: number }
  recordHouseholdTransfer: (fromAccountId: string, toAccountId: string, amount: number, date: string, memberId: string) => void
  ignoreStatementLine: (id: string) => void
  deleteStatementLine: (id: string) => void
  addSubscription: (sub: Omit<SubscriptionItem, 'id'>) => void
  updateSubscription: (id: string, patch: Partial<SubscriptionItem>) => void
  updateSubscriptionStatus: (id: string, status: SubscriptionItem['status']) => void
  deleteSubscription: (id: string) => void
  addDebt: (debt: Omit<DebtItem, 'id'>) => void
  updateDebt: (id: string, patch: Partial<DebtItem>) => void
  deleteDebt: (id: string) => void

  addGoal: (goal: Omit<FinancialGoal, 'id'>) => void
  updateGoal: (id: string, patch: Partial<FinancialGoal>) => void
  deleteGoal: (id: string) => void
  contributeGoal: (id: string, amount: number, memberId: string, accountId: string) => boolean

  addDocument: (doc: Omit<FamilyDocument, 'id'> & { id?: string }) => FamilyDocument
  ensureBankConnections: () => void
  updateDocument: (id: string, patch: Partial<FamilyDocument>) => void
  toggleFavoriteDoc: (id: string) => void
  deleteDocument: (id: string) => void

  addMember: (member: Omit<FamilyMember, 'id'>) => void
  updateMember: (id: string, patch: Partial<FamilyMember>) => void
  updateMemberPermissions: (id: string, patch: Partial<FamilyMember['permissions']>) => void
  deleteMember: (id: string) => boolean

  addEvent: (ev: Omit<CalendarEvent, 'id'>) => void
  updateEvent: (id: string, patch: Partial<CalendarEvent>) => void
  deleteEvent: (id: string) => void
  addTask: (task: Omit<FamilyTask, 'id'>) => void
  updateTask: (id: string, patch: Partial<FamilyTask>) => void
  updateTaskStatus: (id: string, status: FamilyTask['status']) => void
  deleteTask: (id: string) => void
  addShoppingItem: (item: Omit<ShoppingItem, 'id'>) => void
  updateShoppingItem: (id: string, patch: Partial<ShoppingItem>) => void
  toggleShoppingItem: (id: string) => void
  removeShoppingItem: (id: string) => void

  addInventoryItem: (item: Omit<InventoryItem, 'id'>) => void
  updateInventoryItem: (id: string, patch: Partial<InventoryItem>) => void
  deleteInventoryItem: (id: string) => void
  addAsset: (asset: Omit<AssetItem, 'id'>) => void
  updateAsset: (id: string, patch: Partial<AssetItem>) => void
  deleteAsset: (id: string) => void
  addInsurance: (policy: Omit<InsurancePolicy, 'id'>) => void
  updateInsurance: (id: string, patch: Partial<InsurancePolicy>) => void
  deleteInsurance: (id: string) => void
  addMaintenance: (rec: Omit<MaintenanceRecord, 'id'>) => void
  updateMaintenance: (id: string, patch: Partial<MaintenanceRecord>) => void
  deleteMaintenance: (id: string) => void

  addInboxItem: (item: Omit<InboxItem, 'id'>) => void
  updateInboxItem: (id: string, patch: Partial<InboxItem>) => void
  resolveInboxItem: (id: string, status: 'processed' | 'dismissed') => void
  deleteInboxItem: (id: string) => void

  addEmergencyItem: (item: Omit<EmergencyChecklistItem, 'id'>) => void
  updateEmergencyItem: (id: string, patch: Partial<EmergencyChecklistItem>) => void
  toggleEmergencyCheck: (id: string) => void
  deleteEmergencyItem: (id: string) => void
  addTrustedContact: (contact: Omit<TrustedContact, 'id'>) => void
  updateTrustedContact: (id: string, patch: Partial<TrustedContact>) => void
  deleteTrustedContact: (id: string) => void
  addLegacyItem: (item: Omit<DigitalLegacyItem, 'id'>) => void
  updateLegacyItem: (id: string, patch: Partial<DigitalLegacyItem>) => void
  deleteLegacyItem: (id: string) => void

  dismissInsight: (id: string) => void
  toggleFeatureFlag: (key: string) => void
  addActivity: (actorId: string, actionKey: string, targetLabel: string, module: FamilyActivity['module']) => void

  resetDemoData: () => void
}

const emptyHousehold = createEmptyHouseholdSnapshot()

export const useNestoraStore = create<NestoraState>()(
  persist(
    (set, get) => ({
      settings: emptyHousehold.settings,
      members: emptyHousehold.members,
      accounts: emptyHousehold.accounts,
      transactions: emptyHousehold.transactions,
      budgets: emptyHousehold.budgets,
      cashClosings: emptyHousehold.cashClosings,
      recurringExpenses: emptyHousehold.recurringExpenses,
      bankConnections: emptyHousehold.bankConnections,
      statementLines: emptyHousehold.statementLines,
      subscriptions: emptyHousehold.subscriptions,
      debts: emptyHousehold.debts,
      goals: emptyHousehold.goals,
      documents: emptyHousehold.documents,
      assets: emptyHousehold.assets,
      insurances: emptyHousehold.insurances,
      inventory: emptyHousehold.inventory,
      maintenance: emptyHousehold.maintenance,
      events: emptyHousehold.events,
      tasks: emptyHousehold.tasks,
      shopping: emptyHousehold.shopping,
      inbox: emptyHousehold.inbox,
      trustedContacts: emptyHousehold.trustedContacts,
      emergencyChecklist: emptyHousehold.emergencyChecklist,
      legacyItems: emptyHousehold.legacyItems,
      activity: emptyHousehold.activity,
      insights: emptyHousehold.insights,
      twinScenarios: emptyHousehold.twinScenarios,
      tickets: emptyHousehold.tickets,
      auditLogs: emptyHousehold.auditLogs,
      featureFlags: EMPTY_FEATURE_FLAGS,

      updateSettings: (patch) => {
        if (patch.language) {
          i18n.changeLanguage(patch.language)
        }
        set((s) => ({ settings: { ...s.settings, ...patch } }))
      },

      togglePrivacyMode: () =>
        set((s) => ({ settings: { ...s.settings, privacyMode: !s.settings.privacyMode } })),

      toggleWidgetVisibility: (id) =>
        set((s) => ({
          settings: {
            ...s.settings,
            dashboardWidgets: s.settings.dashboardWidgets.map((w) =>
              w.id === id ? { ...w, visible: !w.visible } : w
            ),
          },
        })),

      moveWidget: (id, direction) =>
        set((s) => {
          const sorted = [...s.settings.dashboardWidgets].sort((a, b) => a.order - b.order)
          const idx = sorted.findIndex((w) => w.id === id)
          if (idx === -1) return s
          const targetIdx = direction === 'up' ? idx - 1 : idx + 1
          if (targetIdx < 0 || targetIdx >= sorted.length) return s
          const temp = sorted[idx]
          sorted[idx] = sorted[targetIdx]
          sorted[targetIdx] = temp
          return {
            settings: {
              ...s.settings,
              dashboardWidgets: sorted.map((w, i) => ({ ...w, order: i })),
            },
          }
        }),

      resetWidgets: () =>
        set((s) => ({ settings: { ...s.settings, dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS } })),

      addTransaction: (tx) => {
        const apply = shouldApplyBalance(tx.status)
        const created: Transaction = { ...tx, id: generateId('tx'), balanceApplied: apply }
        set((s) => ({
          transactions: [created, ...s.transactions],
          accounts: apply ? applyTransactionToAccounts(s.accounts, created, 1) : s.accounts,
        }))
        get().addActivity(tx.memberId, tx.type === 'income' ? 'added_income' : 'added_expense', tx.description, 'finances')
      },

      updateTransaction: (id, patch) =>
        set((s) => {
          const current = s.transactions.find((t) => t.id === id)
          if (!current) return s
          const next: Transaction = { ...current, ...patch }
          const wasApplied = transactionWasApplied(current)
          const willApply = shouldApplyBalance(next.status)
          let accounts = s.accounts
          if (wasApplied) accounts = applyTransactionToAccounts(accounts, current, -1)
          if (willApply) accounts = applyTransactionToAccounts(accounts, next, 1)
          next.balanceApplied = willApply
          return {
            transactions: s.transactions.map((t) => (t.id === id ? next : t)),
            accounts,
          }
        }),

      deleteTransaction: (id) =>
        set((s) => {
          const target = s.transactions.find((t) => t.id === id)
          const reverseBalances = !!target && transactionWasApplied(target)
          return {
            transactions: s.transactions.filter((t) => t.id !== id),
            accounts: reverseBalances && target ? applyTransactionToAccounts(s.accounts, target, -1) : s.accounts,
            recurringExpenses:
              target?.recurringExpenseId
                ? s.recurringExpenses.map((rule) =>
                    rule.id === target.recurringExpenseId
                      ? { ...rule, skippedDates: [...(rule.skippedDates || []), target.date] }
                      : rule
                  )
                : s.recurringExpenses,
            statementLines: (s.statementLines ?? []).map((line) =>
              line.matchedTransactionId === id
                ? { ...line, status: 'unmatched', matchedTransactionId: undefined }
                : line
            ),
          }
        }),

      toggleReconciled: (id) =>
        set((s) => ({
          transactions: s.transactions.map((t) =>
            t.id === id ? { ...t, reconciled: !t.reconciled } : t
          ),
        })),

      importDemoCsv: () => {
        const account = get().accounts.find((item) => item.type !== 'credit_card') || get().accounts[0]
        const memberId = get().members.find((member) => member.role === 'owner')?.id || get().members[0]?.id
        if (!account || !memberId) return
        const sample: Omit<Transaction, 'id'>[] = [
          { description: 'Supermercado da semana', amount: 84.2, currency: account.currency, type: 'expense', category: 'groceries', accountId: account.id, date: APP_TODAY, memberId, recurrence: 'none', status: 'paid', isShared: true, reconciled: false, notes: 'Importado via CSV de exemplo' },
          { description: 'Transporte público', amount: 40, currency: account.currency, type: 'expense', category: 'transportation', accountId: account.id, date: APP_TODAY, memberId, recurrence: 'none', status: 'paid', isShared: true, reconciled: false, notes: 'Importado via CSV de exemplo' },
          { description: 'Reembolso de saúde', amount: 95, currency: account.currency, type: 'income', category: 'healthcare', accountId: account.id, date: APP_TODAY, memberId, recurrence: 'none', status: 'paid', isShared: true, reconciled: true, notes: 'Importado via CSV de exemplo' },
        ]
        sample.forEach((s) => get().addTransaction(s))
      },

      addRecurringExpense: (rule) => {
        const created: RecurringExpense = {
          ...rule,
          id: generateId('rex'),
          status: rule.status || 'active',
          skippedDates: rule.skippedDates || [],
        }
        set((s) => ({ recurringExpenses: [created, ...s.recurringExpenses] }))
        get().generateRecurringExpenses()
        get().addActivity(rule.memberId, 'added_expense', rule.description, 'finances')
      },

      updateRecurringExpense: (id, patch) => {
        set((s) => ({
          recurringExpenses: s.recurringExpenses.map((rule) => (rule.id === id ? { ...rule, ...patch, id } : rule)),
          transactions: s.transactions.map((tx) => {
            if (tx.recurringExpenseId !== id || tx.status === 'paid') return tx
            const next = s.recurringExpenses.find((rule) => rule.id === id)
            const merged = next ? { ...next, ...patch, id } : undefined
            if (!merged) return tx
            return {
              ...tx,
              description: merged.description,
              amount: merged.amount,
              currency: merged.currency,
              category: merged.category,
              accountId: merged.accountId,
              memberId: merged.memberId,
              recurrence: merged.frequency,
              isShared: merged.isShared,
              notes: merged.notes,
            }
          }),
        }))
        get().generateRecurringExpenses()
      },

      updateRecurringExpenseStatus: (id, status) => {
        set((s) => ({
          recurringExpenses: s.recurringExpenses.map((rule) => (rule.id === id ? { ...rule, status } : rule)),
          transactions:
            status === 'paused'
              ? s.transactions.filter(
                  (tx) => tx.recurringExpenseId !== id || tx.status === 'paid' || tx.date < APP_TODAY
                )
              : s.transactions,
        }))
        if (status === 'active') get().generateRecurringExpenses()
      },

      deleteRecurringExpense: (id) =>
        set((s) => {
          const removedIds = new Set(
            s.transactions
              .filter((tx) => tx.recurringExpenseId === id && tx.status !== 'paid')
              .map((tx) => tx.id)
          )
          return {
            recurringExpenses: s.recurringExpenses.filter((rule) => rule.id !== id),
            transactions: s.transactions.filter((tx) => tx.recurringExpenseId !== id || tx.status === 'paid'),
            statementLines: (s.statementLines ?? []).map((line) =>
              line.matchedTransactionId && removedIds.has(line.matchedTransactionId)
                ? { ...line, status: 'unmatched', matchedTransactionId: undefined }
                : line
            ),
          }
        }),

      generateRecurringExpenses: () =>
        set((s) => {
          const rules = s.recurringExpenses ?? []
          let transactions = [...s.transactions]
          let changed = false

          for (const rule of rules) {
            const validDates = new Set(occurrenceDates(rule))
            const before = transactions.length
            transactions = transactions.filter(
              (tx) => tx.recurringExpenseId !== rule.id || validDates.has(tx.date)
            )
            if (transactions.length !== before) changed = true
            if (rule.status !== 'active') continue
            const skipped = new Set(rule.skippedDates || [])
            for (const date of occurrenceDates(rule)) {
              if (skipped.has(date)) continue
              const existing = findExistingOccurrence(transactions, rule, date)
              const installment = installmentForDate(rule, date)
              if (existing) {
                if (
                  existing.recurringExpenseId !== rule.id ||
                  existing.recurrence !== rule.frequency ||
                  existing.installment?.current !== installment?.current ||
                  existing.installment?.total !== installment?.total
                ) {
                  transactions = transactions.map((tx) =>
                    tx.id === existing.id
                      ? { ...tx, recurringExpenseId: rule.id, recurrence: rule.frequency, installment }
                      : tx
                  )
                  changed = true
                }
                continue
              }
              transactions = [
                {
                  id: generateId('tx'),
                  description: rule.description,
                  amount: rule.amount,
                  currency: rule.currency,
                  type: 'expense',
                  category: rule.category,
                  accountId: rule.accountId,
                  date,
                  memberId: rule.memberId,
                  recurrence: rule.frequency,
                  status: statusForOccurrence(date),
                  isShared: rule.isShared,
                  notes: rule.notes,
                  assetId: rule.assetId,
                  recurringExpenseId: rule.id,
                  installment,
                  reconciled: date < APP_TODAY,
                  balanceApplied: false,
                },
                ...transactions,
              ]
              changed = true
            }
          }

          return changed ? { transactions } : s
        }),

      addAccount: (acc) => {
        set((s) => ({ accounts: [...s.accounts, { ...acc, id: generateId('acc') }] }))
        get().ensureBankConnections()
      },

      updateAccount: (id, patch) => {
        set((s) => ({
          accounts: s.accounts.map((account) => (account.id === id ? { ...account, ...patch, id } : account)),
        }))
        get().ensureBankConnections()
      },

      deleteAccount: (id) => {
        const state = get()
        const inUse =
          state.transactions.some((tx) => tx.accountId === id || tx.toAccountId === id) ||
          state.recurringExpenses.some((rule) => rule.accountId === id) ||
          state.subscriptions.some((sub) => sub.accountId === id)
        if (inUse) return false
        set((s) => ({
          accounts: s.accounts.filter((account) => account.id !== id),
          bankConnections: s.bankConnections.filter((connection) => connection.accountId !== id),
          statementLines: s.statementLines.filter((line) => line.accountId !== id),
        }))
        get().ensureBankConnections()
        return true
      },

      ensureBankConnections: () => {
        const state = get()
        const detect = (account: (typeof state.accounts)[number]) => {
          const text = `${account.institution} ${account.name}`.toLowerCase()
          if (/\baib\b|allied irish/.test(text)) return 'aib' as const
          if (/bank of ireland|\bboi\b/.test(text)) return 'boi' as const
          return null
        }
        const next = state.bankConnections.map((connection) => {
          const account = state.accounts.find((item) => detect(item) === connection.provider)
          return account ? { ...connection, accountId: account.id } : connection
        })
        ;(['aib', 'boi'] as const).forEach((provider) => {
          const account = state.accounts.find((item) => detect(item) === provider)
          if (!account || next.some((item) => item.provider === provider)) return
          next.push({
            id: generateId('bank'),
            provider,
            accountId: account.id,
            status: 'needs_statement',
          })
        })
        const unchanged =
          next.length === state.bankConnections.length &&
          next.every((connection, index) => connection.accountId === state.bankConnections[index]?.accountId && connection.provider === state.bankConnections[index]?.provider)
        if (!unchanged) set({ bankConnections: next })
      },

      addBudget: (budget) =>
        set((s) => ({ budgets: [...s.budgets, { ...budget, id: generateId('bdg') }] })),

      updateBudgetLimit: (id, limit) =>
        set((s) => ({
          budgets: s.budgets.map((b) => (b.id === id ? { ...b, limit } : b)),
        })),

      deleteBudget: (id) =>
        set((s) => ({ budgets: s.budgets.filter((budget) => budget.id !== id) })),

      toggleBudgetRollover: (id) =>
        set((s) => ({
          budgets: s.budgets.map((b) => (b.id === id ? { ...b, rollover: !b.rollover } : b)),
        })),

      closeCashPeriod: (closing) =>
        set((s) => {
          if (s.cashClosings.some((c) => c.id === closing.id)) return s
          return {
            cashClosings: [
              {
                ...closing,
                closedAt: new Date().toISOString(),
              },
              ...s.cashClosings,
            ],
          }
        }),

      reopenCashPeriod: (id) =>
        set((s) => ({
          cashClosings: s.cashClosings.filter((c) => c.id !== id),
        })),

      importBankStatement: (provider, csv, sourceLabel) => {
        get().ensureBankConnections()
        const connection = get().bankConnections.find((item) => item.provider === provider)
        if (!connection) return 0
        const parsed = parseBankStatement(csv, connection.accountId, connection.id, sourceLabel)
        if (parsed.length === 0) return 0
        const existing = new Set(get().statementLines.map(statementFingerprint))
        const fresh = parsed.filter((line) => !existing.has(statementFingerprint(line)))
        const last = parsed[parsed.length - 1]
        set((s) => ({
          statementLines: [...fresh, ...s.statementLines],
          bankConnections: s.bankConnections.map((item) =>
            item.id === connection.id
              ? {
                  ...item,
                  status: 'imported',
                  lastImportedAt: new Date().toISOString(),
                  lastStatementBalance: last.balance,
                  lastStatementDate: last.date,
                  lastSourceLabel: sourceLabel,
                }
              : item
          ),
        }))
        get().previewBankIntelligence()
        return fresh.length
      },

      loadDemoBankStatement: (provider) =>
        get().importBankStatement(provider, DEMO_STATEMENTS[provider], provider === 'aib' ? 'Extrato demo AIB' : 'Extrato demo Bank of Ireland'),

      previewBankIntelligence: () => {
        const state = get()
        let lines = matchStatementLines(state.statementLines, state.transactions)
        lines = pairTransferLines(lines, state.bankConnections, state.accounts)
        set({ statementLines: lines })
      },

      applyBankIntelligence: (start, end) => {
        const state = get()
        const inPeriod = (date: string) => date >= start && date <= end
        let lines = matchStatementLines(state.statementLines, state.transactions)
        lines = pairTransferLines(lines, state.bankConnections, state.accounts)

        const matchedIds = lines
          .filter((line) => inPeriod(line.date) && line.status === 'matched' && line.matchedTransactionId)
          .map((line) => line.matchedTransactionId as string)

        const created: Transaction[] = []
        const usedPairs = new Set<string>()
        const memberId = state.members.find((member) => member.role === 'owner')?.id || state.members[0]?.id || ''

        for (const line of lines) {
          if (!inPeriod(line.date)) continue
          if (line.status === 'transfer' && line.transferPairId && line.amount < 0 && !usedPairs.has(line.id)) {
            const pair = lines.find((item) => item.id === line.transferPairId)
            if (!pair) continue
            usedPairs.add(line.id)
            usedPairs.add(pair.id)
            const tx: Transaction = {
              id: generateId('tx'),
              description: `Transferência ${state.accounts.find((a) => a.id === line.accountId)?.name || 'AIB'} → ${state.accounts.find((a) => a.id === pair.accountId)?.name || 'Bank of Ireland'}`,
              amount: Math.abs(line.amount),
              currency: 'EUR',
              type: 'transfer',
              category: 'savings',
              accountId: line.accountId,
              toAccountId: pair.accountId,
              date: line.date,
              memberId,
              recurrence: 'none',
              status: 'paid',
              isShared: true,
              reconciled: true,
              notes: 'Detectada automaticamente nos extratos AIB e Bank of Ireland.',
              balanceApplied: true,
            }
            created.push(tx)
            line.matchedTransactionId = tx.id
            pair.matchedTransactionId = tx.id
            line.status = 'imported'
            pair.status = 'imported'
          }
        }

        for (const line of lines) {
          if (!inPeriod(line.date) || line.status !== 'unmatched') continue
          const tx: Transaction = {
            id: generateId('tx'),
            description: line.description,
            amount: Math.abs(line.amount),
            currency: 'EUR',
            type: line.amount > 0 ? 'income' : 'expense',
            category: line.amount > 0 ? 'income' : line.suggestedCategory,
            accountId: line.accountId,
            date: line.date,
            memberId,
            recurrence: 'none',
            status: 'paid',
            isShared: true,
            reconciled: true,
            notes: `Lançado a partir do extrato ${line.sourceLabel || 'bancário'}.`,
            balanceApplied: true,
          }
          created.push(tx)
          line.matchedTransactionId = tx.id
          line.status = 'imported'
        }

        set((s) => {
          let accounts = s.accounts
          for (const tx of created) {
            accounts = accounts.map((acc) => {
              if (acc.id === tx.accountId) {
                const delta = tx.type === 'income' ? tx.amount : -tx.amount
                return { ...acc, balance: Number((acc.balance + delta).toFixed(2)) }
              }
              if (tx.type === 'transfer' && tx.toAccountId && acc.id === tx.toAccountId) {
                return { ...acc, balance: Number((acc.balance + tx.amount).toFixed(2)) }
              }
              return acc
            })
          }
          return {
            statementLines: lines,
            transactions: [
              ...created,
              ...s.transactions.map((tx) => (matchedIds.includes(tx.id) ? { ...tx, reconciled: true } : tx)),
            ],
            accounts,
          }
        })

        return {
          matched: matchedIds.length,
          imported: created.filter((tx) => tx.type !== 'transfer').length,
          transfers: created.filter((tx) => tx.type === 'transfer').length,
        }
      },

      recordHouseholdTransfer: (fromAccountId, toAccountId, amount, date, memberId) => {
        if (!fromAccountId || !toAccountId || fromAccountId === toAccountId || amount <= 0) return
        const from = get().accounts.find((account) => account.id === fromAccountId)
        const to = get().accounts.find((account) => account.id === toAccountId)
        get().addTransaction({
          description: `Transferência ${from?.name || 'conta'} → ${to?.name || 'conta'}`,
          amount,
          currency: from?.currency || 'EUR',
          type: 'transfer',
          category: 'savings',
          accountId: fromAccountId,
          toAccountId,
          date,
          memberId,
          recurrence: 'none',
          status: 'paid',
          isShared: true,
          reconciled: false,
          notes: 'Registo interno. O envio do dinheiro continua no aplicativo do banco.',
        })
      },

      ignoreStatementLine: (id) =>
        set((s) => ({
          statementLines: s.statementLines.map((line) => (line.id === id ? { ...line, status: 'ignored' } : line)),
        })),

      deleteStatementLine: (id) =>
        set((s) => ({
          statementLines: s.statementLines.filter((line) => line.id !== id),
        })),

      addSubscription: (sub) =>
        set((s) => ({ subscriptions: [...s.subscriptions, { ...sub, id: generateId('sub') }] })),

      updateSubscription: (id, patch) =>
        set((s) => ({
          subscriptions: s.subscriptions.map((sub) => (sub.id === id ? { ...sub, ...patch, id } : sub)),
        })),

      updateSubscriptionStatus: (id, status) =>
        set((s) => ({
          subscriptions: s.subscriptions.map((sub) => (sub.id === id ? { ...sub, status } : sub)),
        })),

      deleteSubscription: (id) =>
        set((s) => ({ subscriptions: s.subscriptions.filter((sub) => sub.id !== id) })),

      addDebt: (debt) =>
        set((s) => ({ debts: [...s.debts, { ...debt, id: generateId('debt') }] })),

      updateDebt: (id, patch) =>
        set((s) => ({
          debts: s.debts.map((debt) => (debt.id === id ? { ...debt, ...patch, id } : debt)),
        })),

      deleteDebt: (id) =>
        set((s) => ({ debts: s.debts.filter((debt) => debt.id !== id) })),

      addGoal: (goal) =>
        set((s) => ({ goals: [...s.goals, { ...goal, id: generateId('goal') }] })),

      updateGoal: (id, patch) =>
        set((s) => ({
          goals: s.goals.map((goal) => (goal.id === id ? { ...goal, ...patch, id } : goal)),
        })),

      deleteGoal: (id) =>
        set((s) => ({ goals: s.goals.filter((goal) => goal.id !== id) })),

      contributeGoal: (id, amount, memberId, accountId) => {
        if (amount <= 0) return false
        const account = get().accounts.find((item) => item.id === accountId)
        const goal = get().goals.find((item) => item.id === id)
        if (!account || !goal || account.type === 'credit_card') return false
        const debit = convertCurrency(amount, goal.currency, account.currency)
        if (account.balance < debit) return false
        const today = APP_TODAY
        set((s) => ({
          accounts: s.accounts.map((item) =>
            item.id === accountId ? { ...item, balance: Number((item.balance - debit).toFixed(2)) } : item
          ),
          goals: s.goals.map((g) => {
            if (g.id !== id) return g
            const existing = g.contributors.find((c) => c.memberId === memberId)
            const contributors = existing
              ? g.contributors.map((c) => (c.memberId === memberId ? { ...c, amount: c.amount + amount } : c))
              : [...g.contributors, { memberId, amount }]
            return {
              ...g,
              currentAmount: g.currentAmount + amount,
              contributors,
              history: [...g.history, { date: today, amount, memberId }],
            }
          }),
        }))
        get().addActivity(memberId, 'contributed_goal', goal.title, 'finances')
        return true
      },

      addDocument: (doc) => {
        const created: FamilyDocument = { ...doc, id: doc.id || generateId('doc') }
        set((s) => ({ documents: [created, ...s.documents] }))
        get().addActivity(doc.memberId || get().members[0]?.id || 'mem_owner', 'uploaded_doc', doc.title, 'documents')
        return created
      },

      updateDocument: (id, patch) =>
        set((s) => ({
          documents: s.documents.map((d) => (d.id === id ? { ...d, ...patch } : d)),
        })),

      toggleFavoriteDoc: (id) =>
        set((s) => ({
          documents: s.documents.map((d) => (d.id === id ? { ...d, isFavorite: !d.isFavorite } : d)),
        })),

      deleteDocument: (id) =>
        set((s) => ({
          documents: s.documents.filter((d) => d.id !== id),
        })),

      addMember: (member) =>
        set((s) => ({ members: [...s.members, { ...member, id: generateId('mem') }] })),

      updateMember: (id, patch) =>
        set((s) => ({
          members: s.members.map((member) => {
            if (member.id !== id) return member
            const next = { ...member, ...patch, id }
            if (member.role === 'owner') next.role = 'owner'
            return next
          }),
        })),

      updateMemberPermissions: (id, patch) =>
        set((s) => ({
          members: s.members.map((m) =>
            m.id === id ? { ...m, permissions: { ...m.permissions, ...patch } } : m
          ),
        })),

      deleteMember: (id) => {
        const member = get().members.find((item) => item.id === id)
        if (!member || member.role === 'owner') return false
        set((s) => ({ members: s.members.filter((item) => item.id !== id) }))
        return true
      },

      addEvent: (ev) =>
        set((s) => ({ events: [...s.events, { ...ev, id: generateId('ev') }] })),

      updateEvent: (id, patch) =>
        set((s) => ({
          events: s.events.map((event) => (event.id === id ? { ...event, ...patch, id } : event)),
        })),

      deleteEvent: (id) =>
        set((s) => ({ events: s.events.filter((event) => event.id !== id) })),

      addTask: (task) =>
        set((s) => ({ tasks: [{ ...task, id: generateId('tsk') }, ...s.tasks] })),

      updateTask: (id, patch) =>
        set((s) => ({
          tasks: s.tasks.map((task) => (task.id === id ? { ...task, ...patch, id } : task)),
        })),

      updateTaskStatus: (id, status) =>
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, status } : t)),
        })),

      deleteTask: (id) =>
        set((s) => ({ tasks: s.tasks.filter((task) => task.id !== id) })),

      addShoppingItem: (item) =>
        set((s) => ({ shopping: [{ ...item, id: generateId('shp') }, ...s.shopping] })),

      updateShoppingItem: (id, patch) =>
        set((s) => ({
          shopping: s.shopping.map((item) => (item.id === id ? { ...item, ...patch, id } : item)),
        })),

      toggleShoppingItem: (id) =>
        set((s) => ({
          shopping: s.shopping.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)),
        })),

      removeShoppingItem: (id) =>
        set((s) => ({ shopping: s.shopping.filter((i) => i.id !== id) })),

      addInventoryItem: (item) =>
        set((s) => ({ inventory: [{ ...item, id: generateId('inv') }, ...s.inventory] })),

      updateInventoryItem: (id, patch) =>
        set((s) => ({
          inventory: s.inventory.map((item) => (item.id === id ? { ...item, ...patch, id } : item)),
        })),

      deleteInventoryItem: (id) =>
        set((s) => ({ inventory: s.inventory.filter((item) => item.id !== id) })),

      addAsset: (asset) =>
        set((s) => ({ assets: [...s.assets, { ...asset, id: generateId('asset') }] })),

      updateAsset: (id, patch) =>
        set((s) => ({
          assets: s.assets.map((asset) => {
            if (asset.id !== id) return asset
            const next = { ...asset, ...patch, id }
            if (patch.currentValue !== undefined) {
              next.valueHistory = [...(asset.valueHistory || []), { period: APP_TODAY.slice(0, 4), value: patch.currentValue }]
            }
            return next
          }),
        })),

      deleteAsset: (id) =>
        set((s) => ({
          assets: s.assets.filter((asset) => asset.id !== id),
          documents: s.documents.map((doc) => (doc.assetId === id ? { ...doc, assetId: undefined } : doc)),
          insurances: s.insurances.map((policy) => (policy.assetId === id ? { ...policy, assetId: undefined } : policy)),
        })),

      addInsurance: (policy) =>
        set((s) => ({ insurances: [...s.insurances, { ...policy, id: generateId('ins') }] })),

      updateInsurance: (id, patch) =>
        set((s) => ({
          insurances: s.insurances.map((policy) => (policy.id === id ? { ...policy, ...patch, id } : policy)),
        })),

      deleteInsurance: (id) =>
        set((s) => ({ insurances: s.insurances.filter((policy) => policy.id !== id) })),

      addMaintenance: (rec) =>
        set((s) => ({ maintenance: [{ ...rec, id: generateId('mnt') }, ...s.maintenance] })),

      updateMaintenance: (id, patch) =>
        set((s) => ({
          maintenance: s.maintenance.map((item) => (item.id === id ? { ...item, ...patch, id } : item)),
        })),

      deleteMaintenance: (id) =>
        set((s) => ({ maintenance: s.maintenance.filter((item) => item.id !== id) })),

      addInboxItem: (item) =>
        set((s) => ({ inbox: [{ ...item, id: generateId('inb') }, ...s.inbox] })),

      updateInboxItem: (id, patch) =>
        set((s) => ({
          inbox: s.inbox.map((item) => (item.id === id ? { ...item, ...patch, id } : item)),
        })),

      resolveInboxItem: (id, status) =>
        set((s) => ({
          inbox: s.inbox.map((i) => (i.id === id ? { ...i, status } : i)),
        })),

      deleteInboxItem: (id) =>
        set((s) => ({ inbox: s.inbox.filter((item) => item.id !== id) })),

      addEmergencyItem: (item) =>
        set((s) => ({ emergencyChecklist: [...s.emergencyChecklist, { ...item, id: generateId('emg') }] })),

      updateEmergencyItem: (id, patch) =>
        set((s) => ({
          emergencyChecklist: s.emergencyChecklist.map((item) => (item.id === id ? { ...item, ...patch, id } : item)),
        })),

      toggleEmergencyCheck: (id) =>
        set((s) => ({
          emergencyChecklist: s.emergencyChecklist.map((c) =>
            c.id === id ? { ...c, completed: !c.completed } : c
          ),
        })),

      deleteEmergencyItem: (id) =>
        set((s) => ({ emergencyChecklist: s.emergencyChecklist.filter((item) => item.id !== id) })),

      addTrustedContact: (contact) =>
        set((s) => ({ trustedContacts: [...s.trustedContacts, { ...contact, id: generateId('tc') }] })),

      updateTrustedContact: (id, patch) =>
        set((s) => ({
          trustedContacts: s.trustedContacts.map((contact) => (contact.id === id ? { ...contact, ...patch, id } : contact)),
        })),

      deleteTrustedContact: (id) =>
        set((s) => ({
          trustedContacts: s.trustedContacts.filter((contact) => contact.id !== id),
          legacyItems: s.legacyItems.map((item) =>
            item.designatedContactId === id ? { ...item, designatedContactId: '' } : item
          ),
        })),

      addLegacyItem: (item) =>
        set((s) => ({ legacyItems: [...s.legacyItems, { ...item, id: generateId('leg') }] })),

      updateLegacyItem: (id, patch) =>
        set((s) => ({
          legacyItems: s.legacyItems.map((item) => (item.id === id ? { ...item, ...patch, id } : item)),
        })),

      deleteLegacyItem: (id) =>
        set((s) => ({ legacyItems: s.legacyItems.filter((item) => item.id !== id) })),

      dismissInsight: (id) =>
        set((s) => ({
          insights: buildHouseholdInsights(s).map((ins) => (ins.id === id ? { ...ins, dismissed: true } : ins)),
        })),

      toggleFeatureFlag: (key) =>
        set((s) => ({
          featureFlags: s.featureFlags.map((f) => (f.key === key ? { ...f, enabled: !f.enabled } : f)),
          auditLogs: [
            {
              id: generateId('aud'),
              timestamp: new Date().toISOString(),
              actor: 'admin.ops@nestora',
              action: `Toggled flag ${key}`,
              scope: 'platform.flags',
              status: 'ok',
            },
            ...s.auditLogs,
          ],
        })),

      addActivity: (actorId, actionKey, targetLabel, module) =>
        set((s) => ({
          activity: [
            {
              id: generateId('act'),
              actorId,
              actionKey,
              targetLabel,
              timestamp: new Date().toISOString(),
              module,
            },
            ...s.activity,
          ].slice(0, 20),
        })),

      resetDemoData: () => {
        const current = get()
        const owner = current.members.find((member) => member.role === 'owner') ?? current.members[0]
        const empty = createEmptyHouseholdSnapshot({
          familyName: current.settings.familyName,
          ownerName: owner?.name,
          email: owner?.email,
        })
        i18n.changeLanguage(current.settings.language)
        set({
          ...empty,
          settings: {
            ...empty.settings,
            language: current.settings.language,
            primaryCurrency: current.settings.primaryCurrency,
            country: current.settings.country,
            billingMarket: current.settings.billingMarket,
            timezone: current.settings.timezone,
            theme: current.settings.theme,
            familyName: current.settings.familyName,
            onboardingCompleted: current.settings.onboardingCompleted,
          },
        })
        get().generateRecurringExpenses()
      },
    }),
    {
      name: 'nestora-os-v2',
      partialize: (state) => ({
        ...state,
        // Never persist temporary browser object URLs
        documents: state.documents.map(({ localPreviewUrl, ...rest }) => rest),
      }),
      merge: (persisted, current) => {
        const stored = (persisted || {}) as Partial<typeof current>
        return {
          ...current,
          ...stored,
          accounts: stored.accounts ?? current.accounts,
          cashClosings: stored.cashClosings ?? current.cashClosings,
          recurringExpenses: stored.recurringExpenses ?? current.recurringExpenses,
          bankConnections: stored.bankConnections ?? current.bankConnections,
          statementLines: stored.statementLines ?? current.statementLines,
          transactions: (stored.transactions ?? current.transactions).map((tx) => ({
            ...tx,
            balanceApplied: transactionWasApplied(tx),
          })),
        }
      },
      onRehydrateStorage: () => (state) => {
        if (state?.settings.language) {
          i18n.changeLanguage(state.settings.language)
        }
        state?.generateRecurringExpenses()
      },
    }
  )
)
