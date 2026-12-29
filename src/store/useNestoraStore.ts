import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import i18n from '@/i18n'
import { generateId } from '@/lib/utils'
import {
  DEFAULT_DASHBOARD_WIDGETS,
  DEFAULT_SETTINGS,
  INITIAL_ACCOUNTS,
  INITIAL_ACTIVITY,
  INITIAL_ASSETS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BANK_CONNECTIONS,
  INITIAL_BUDGETS,
  INITIAL_CASH_CLOSINGS,
  INITIAL_DEBTS,
  INITIAL_DOCUMENTS,
  INITIAL_EMERGENCY_CHECKLIST,
  INITIAL_EVENTS,
  INITIAL_GOALS,
  INITIAL_INBOX,
  INITIAL_INSIGHTS,
  INITIAL_INSURANCES,
  INITIAL_INVENTORY,
  INITIAL_LEGACY_ITEMS,
  INITIAL_MAINTENANCE,
  INITIAL_MEMBERS,
  INITIAL_RECURRING_EXPENSES,
  INITIAL_SHOPPING,
  INITIAL_SUBSCRIPTIONS,
  INITIAL_TASKS,
  INITIAL_TICKETS,
  INITIAL_TRANSACTIONS,
  INITIAL_TRUSTED_CONTACTS,
  TWIN_PRESETS,
} from '@/data/mockData'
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
  updateRecurringExpenseStatus: (id: string, status: RecurringExpense['status']) => void
  deleteRecurringExpense: (id: string) => void
  generateRecurringExpenses: () => void

  addAccount: (acc: Omit<FinancialAccount, 'id'>) => void
  updateBudgetLimit: (id: string, limit: number) => void
  toggleBudgetRollover: (id: string) => void
  closeCashPeriod: (closing: Omit<CashClosing, 'closedAt'>) => void
  reopenCashPeriod: (id: string) => void
  importBankStatement: (provider: BankProvider, csv: string, sourceLabel: string) => number
  loadDemoBankStatement: (provider: BankProvider) => number
  previewBankIntelligence: () => void
  applyBankIntelligence: (start: string, end: string) => { matched: number; imported: number; transfers: number }
  recordHouseholdTransfer: (fromAccountId: string, toAccountId: string, amount: number, date: string, memberId: string) => void
  ignoreStatementLine: (id: string) => void
  addSubscription: (sub: Omit<SubscriptionItem, 'id'>) => void
  updateSubscriptionStatus: (id: string, status: SubscriptionItem['status']) => void

  addGoal: (goal: Omit<FinancialGoal, 'id'>) => void
  contributeGoal: (id: string, amount: number, memberId: string, accountId: string) => boolean

  addDocument: (doc: Omit<FamilyDocument, 'id'>) => FamilyDocument
  updateDocument: (id: string, patch: Partial<FamilyDocument>) => void
  toggleFavoriteDoc: (id: string) => void
  deleteDocument: (id: string) => void

  addMember: (member: Omit<FamilyMember, 'id'>) => void
  updateMemberPermissions: (id: string, patch: Partial<FamilyMember['permissions']>) => void

  addEvent: (ev: Omit<CalendarEvent, 'id'>) => void
  addTask: (task: Omit<FamilyTask, 'id'>) => void
  updateTaskStatus: (id: string, status: FamilyTask['status']) => void
  addShoppingItem: (item: Omit<ShoppingItem, 'id'>) => void
  toggleShoppingItem: (id: string) => void
  removeShoppingItem: (id: string) => void

  addInventoryItem: (item: Omit<InventoryItem, 'id'>) => void
  addAsset: (asset: Omit<AssetItem, 'id'>) => void
  addMaintenance: (rec: Omit<MaintenanceRecord, 'id'>) => void

  addInboxItem: (item: Omit<InboxItem, 'id'>) => void
  resolveInboxItem: (id: string, status: 'processed' | 'dismissed') => void

  toggleEmergencyCheck: (id: string) => void
  addTrustedContact: (contact: Omit<TrustedContact, 'id'>) => void
  addLegacyItem: (item: Omit<DigitalLegacyItem, 'id'>) => void

  dismissInsight: (id: string) => void
  toggleFeatureFlag: (key: string) => void
  addActivity: (actorId: string, actionKey: string, targetLabel: string, module: FamilyActivity['module']) => void

  resetDemoData: () => void
}

const initialFlags = [
  { key: 'document_intelligence_v2', label: 'Document Intelligence v2 (split view)', enabled: true },
  { key: 'family_twin_monte_carlo', label: 'Family Twin advanced resilience curve', enabled: true },
  { key: 'life_graph_export', label: 'Life Graph PNG/SVG export (beta)', enabled: false },
  { key: 'open_banking_sandbox', label: 'Open Banking sandbox preview', enabled: false },
  { key: 'digital_legacy_vault', label: 'Digital Legacy release prototype', enabled: true },
]

export const useNestoraStore = create<NestoraState>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_SETTINGS,
      members: INITIAL_MEMBERS,
      accounts: INITIAL_ACCOUNTS,
      transactions: INITIAL_TRANSACTIONS,
      budgets: INITIAL_BUDGETS,
      cashClosings: INITIAL_CASH_CLOSINGS,
      recurringExpenses: INITIAL_RECURRING_EXPENSES,
      bankConnections: INITIAL_BANK_CONNECTIONS,
      statementLines: [],
      subscriptions: INITIAL_SUBSCRIPTIONS,
      debts: INITIAL_DEBTS,
      goals: INITIAL_GOALS,
      documents: INITIAL_DOCUMENTS,
      assets: INITIAL_ASSETS,
      insurances: INITIAL_INSURANCES,
      inventory: INITIAL_INVENTORY,
      maintenance: INITIAL_MAINTENANCE,
      events: INITIAL_EVENTS,
      tasks: INITIAL_TASKS,
      shopping: INITIAL_SHOPPING,
      inbox: INITIAL_INBOX,
      trustedContacts: INITIAL_TRUSTED_CONTACTS,
      emergencyChecklist: INITIAL_EMERGENCY_CHECKLIST,
      legacyItems: INITIAL_LEGACY_ITEMS,
      activity: INITIAL_ACTIVITY,
      insights: INITIAL_INSIGHTS,
      twinScenarios: TWIN_PRESETS,
      tickets: INITIAL_TICKETS,
      auditLogs: INITIAL_AUDIT_LOGS,
      featureFlags: initialFlags,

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
        const sample: Omit<Transaction, 'id'>[] = [
          { description: 'Lidl Express — Dublin', amount: 84.2, currency: 'EUR', type: 'expense', category: 'groceries', accountId: 'acc_credit_eur', date: '2026-12-27', memberId: 'mem_clara', recurrence: 'none', status: 'paid', isShared: true, reconciled: false, notes: 'Importado via CSV demo' },
          { description: 'Dart / Luas Leap Card Top-up', amount: 40, currency: 'EUR', type: 'expense', category: 'transportation', accountId: 'acc_aib', date: '2026-12-25', memberId: 'mem_rafael', recurrence: 'none', status: 'paid', isShared: true, reconciled: false, notes: 'Importado via CSV demo' },
          { description: 'Reembolso Despesa Médica VHI', amount: 95, currency: 'EUR', type: 'income', category: 'healthcare', accountId: 'acc_aib', date: '2026-12-23', memberId: 'mem_clara', recurrence: 'none', status: 'paid', isShared: true, reconciled: true, notes: 'Importado via CSV demo' },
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

      addAccount: (acc) =>
        set((s) => ({ accounts: [...s.accounts, { ...acc, id: generateId('acc') }] })),

      updateBudgetLimit: (id, limit) =>
        set((s) => ({
          budgets: s.budgets.map((b) => (b.id === id ? { ...b, limit } : b)),
        })),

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
        const memberId = state.members.find((member) => member.role === 'owner')?.id || state.members[0]?.id || 'mem_rafael'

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

      addSubscription: (sub) =>
        set((s) => ({ subscriptions: [...s.subscriptions, { ...sub, id: generateId('sub') }] })),

      updateSubscriptionStatus: (id, status) =>
        set((s) => ({
          subscriptions: s.subscriptions.map((sub) => (sub.id === id ? { ...sub, status } : sub)),
        })),

      addGoal: (goal) =>
        set((s) => ({ goals: [...s.goals, { ...goal, id: generateId('goal') }] })),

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
        const created: FamilyDocument = { ...doc, id: generateId('doc') }
        set((s) => ({ documents: [created, ...s.documents] }))
        get().addActivity(doc.memberId || 'mem_rafael', 'uploaded_doc', doc.title, 'documents')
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

      updateMemberPermissions: (id, patch) =>
        set((s) => ({
          members: s.members.map((m) =>
            m.id === id ? { ...m, permissions: { ...m.permissions, ...patch } } : m
          ),
        })),

      addEvent: (ev) =>
        set((s) => ({ events: [...s.events, { ...ev, id: generateId('ev') }] })),

      addTask: (task) =>
        set((s) => ({ tasks: [{ ...task, id: generateId('tsk') }, ...s.tasks] })),

      updateTaskStatus: (id, status) =>
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === id ? { ...t, status } : t)),
        })),

      addShoppingItem: (item) =>
        set((s) => ({ shopping: [{ ...item, id: generateId('shp') }, ...s.shopping] })),

      toggleShoppingItem: (id) =>
        set((s) => ({
          shopping: s.shopping.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)),
        })),

      removeShoppingItem: (id) =>
        set((s) => ({ shopping: s.shopping.filter((i) => i.id !== id) })),

      addInventoryItem: (item) =>
        set((s) => ({ inventory: [{ ...item, id: generateId('inv') }, ...s.inventory] })),

      addAsset: (asset) =>
        set((s) => ({ assets: [...s.assets, { ...asset, id: generateId('asset') }] })),

      addMaintenance: (rec) =>
        set((s) => ({ maintenance: [{ ...rec, id: generateId('mnt') }, ...s.maintenance] })),

      addInboxItem: (item) =>
        set((s) => ({ inbox: [{ ...item, id: generateId('inb') }, ...s.inbox] })),

      resolveInboxItem: (id, status) =>
        set((s) => ({
          inbox: s.inbox.map((i) => (i.id === id ? { ...i, status } : i)),
        })),

      toggleEmergencyCheck: (id) =>
        set((s) => ({
          emergencyChecklist: s.emergencyChecklist.map((c) =>
            c.id === id ? { ...c, completed: !c.completed } : c
          ),
        })),

      addTrustedContact: (contact) =>
        set((s) => ({ trustedContacts: [...s.trustedContacts, { ...contact, id: generateId('tc') }] })),

      addLegacyItem: (item) =>
        set((s) => ({ legacyItems: [...s.legacyItems, { ...item, id: generateId('leg') }] })),

      dismissInsight: (id) =>
        set((s) => ({
          insights: s.insights.map((ins) => (ins.id === id ? { ...ins, dismissed: true } : ins)),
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
        i18n.changeLanguage(DEFAULT_SETTINGS.language)
        set({
          settings: DEFAULT_SETTINGS,
          members: INITIAL_MEMBERS,
          accounts: INITIAL_ACCOUNTS,
          transactions: INITIAL_TRANSACTIONS,
          budgets: INITIAL_BUDGETS,
          cashClosings: INITIAL_CASH_CLOSINGS,
          recurringExpenses: INITIAL_RECURRING_EXPENSES,
          bankConnections: INITIAL_BANK_CONNECTIONS,
          statementLines: [],
          subscriptions: INITIAL_SUBSCRIPTIONS,
          debts: INITIAL_DEBTS,
          goals: INITIAL_GOALS,
          documents: INITIAL_DOCUMENTS,
          assets: INITIAL_ASSETS,
          insurances: INITIAL_INSURANCES,
          inventory: INITIAL_INVENTORY,
          maintenance: INITIAL_MAINTENANCE,
          events: INITIAL_EVENTS,
          tasks: INITIAL_TASKS,
          shopping: INITIAL_SHOPPING,
          inbox: INITIAL_INBOX,
          trustedContacts: INITIAL_TRUSTED_CONTACTS,
          emergencyChecklist: INITIAL_EMERGENCY_CHECKLIST,
          legacyItems: INITIAL_LEGACY_ITEMS,
          activity: INITIAL_ACTIVITY,
          insights: INITIAL_INSIGHTS,
          twinScenarios: TWIN_PRESETS,
          tickets: INITIAL_TICKETS,
          auditLogs: INITIAL_AUDIT_LOGS,
          featureFlags: initialFlags,
        })
        get().generateRecurringExpenses()
      },
    }),
    {
      name: 'nestora-os-v1',
      partialize: (state) => ({
        ...state,
        // Never persist temporary browser object URLs
        documents: state.documents.map(({ localPreviewUrl, ...rest }) => rest),
      }),
      merge: (persisted, current) => {
        const stored = (persisted || {}) as Partial<typeof current>
        const storedAccounts = stored.accounts ?? current.accounts
        const accounts = [
          ...storedAccounts,
          ...INITIAL_ACCOUNTS.filter((account) => !storedAccounts.some((item) => item.id === account.id)),
        ]
        const storedConnections = stored.bankConnections ?? current.bankConnections
        const bankConnections = [
          ...storedConnections,
          ...INITIAL_BANK_CONNECTIONS.filter((connection) => !storedConnections.some((item) => item.id === connection.id)),
        ]
        return {
          ...current,
          ...stored,
          accounts,
          cashClosings: stored.cashClosings ?? current.cashClosings,
          recurringExpenses: stored.recurringExpenses ?? current.recurringExpenses,
          bankConnections,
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
