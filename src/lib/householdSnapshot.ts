import { useNestoraStore } from '@/store/useNestoraStore'
import type {
  AppSettings,
  AssetItem,
  AuditLogEntry,
  BankConnection,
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

export interface HouseholdSnapshot {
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
}

export function isHouseholdSnapshot(value: unknown): value is Partial<HouseholdSnapshot> {
  if (!value || typeof value !== 'object') return false
  const payload = value as Record<string, unknown>
  return Boolean(payload.settings || payload.members || payload.accounts || payload.transactions)
}

export function captureHouseholdSnapshot(): HouseholdSnapshot {
  const state = useNestoraStore.getState()
  return {
    settings: state.settings,
    members: state.members,
    accounts: state.accounts,
    transactions: state.transactions,
    budgets: state.budgets,
    cashClosings: state.cashClosings,
    recurringExpenses: state.recurringExpenses,
    bankConnections: state.bankConnections,
    statementLines: state.statementLines,
    subscriptions: state.subscriptions,
    debts: state.debts,
    goals: state.goals,
    documents: state.documents.map(({ localPreviewUrl: _preview, ...doc }) => doc),
    assets: state.assets,
    insurances: state.insurances,
    inventory: state.inventory,
    maintenance: state.maintenance,
    events: state.events,
    tasks: state.tasks,
    shopping: state.shopping,
    inbox: state.inbox,
    trustedContacts: state.trustedContacts,
    emergencyChecklist: state.emergencyChecklist,
    legacyItems: state.legacyItems,
    activity: state.activity,
    insights: state.insights,
    twinScenarios: state.twinScenarios,
    tickets: state.tickets,
    auditLogs: state.auditLogs,
    featureFlags: state.featureFlags,
  }
}

export function applyHouseholdSnapshot(snapshot: Partial<HouseholdSnapshot>) {
  const current = useNestoraStore.getState()
  useNestoraStore.setState({
    settings: snapshot.settings ?? current.settings,
    members: snapshot.members ?? current.members,
    accounts: snapshot.accounts ?? current.accounts,
    transactions: snapshot.transactions ?? current.transactions,
    budgets: snapshot.budgets ?? current.budgets,
    cashClosings: snapshot.cashClosings ?? current.cashClosings,
    recurringExpenses: snapshot.recurringExpenses ?? current.recurringExpenses,
    bankConnections: snapshot.bankConnections ?? current.bankConnections,
    statementLines: snapshot.statementLines ?? current.statementLines,
    subscriptions: snapshot.subscriptions ?? current.subscriptions,
    debts: snapshot.debts ?? current.debts,
    goals: snapshot.goals ?? current.goals,
    documents: snapshot.documents ?? current.documents,
    assets: snapshot.assets ?? current.assets,
    insurances: snapshot.insurances ?? current.insurances,
    inventory: snapshot.inventory ?? current.inventory,
    maintenance: snapshot.maintenance ?? current.maintenance,
    events: snapshot.events ?? current.events,
    tasks: snapshot.tasks ?? current.tasks,
    shopping: snapshot.shopping ?? current.shopping,
    inbox: snapshot.inbox ?? current.inbox,
    trustedContacts: snapshot.trustedContacts ?? current.trustedContacts,
    emergencyChecklist: snapshot.emergencyChecklist ?? current.emergencyChecklist,
    legacyItems: snapshot.legacyItems ?? current.legacyItems,
    activity: snapshot.activity ?? current.activity,
    insights: snapshot.insights ?? current.insights,
    twinScenarios: snapshot.twinScenarios ?? current.twinScenarios,
    tickets: snapshot.tickets ?? current.tickets,
    auditLogs: snapshot.auditLogs ?? current.auditLogs,
    featureFlags: snapshot.featureFlags ?? current.featureFlags,
  })

  const next = useNestoraStore.getState()
  if (next.settings.language) {
    void import('@/i18n').then((mod) => {
      void mod.default.changeLanguage(next.settings.language)
    })
  }
  next.generateRecurringExpenses()
}
