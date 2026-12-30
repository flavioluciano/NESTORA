import { useNestoraStore } from '@/store/useNestoraStore'
import { createEmptyHouseholdSnapshot } from '@/lib/emptyHousehold'
import { buildHouseholdInsights } from '@/lib/householdInsights'
import { TWIN_PRESETS } from '@/lib/twinPresets'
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
    insights: buildHouseholdInsights(state),
    twinScenarios: state.twinScenarios,
    tickets: state.tickets,
    auditLogs: state.auditLogs,
    featureFlags: state.featureFlags,
  }
}

export function applyHouseholdSnapshot(snapshot: Partial<HouseholdSnapshot>) {
  const empty = createEmptyHouseholdSnapshot({
    familyName: snapshot.settings?.familyName,
    ownerName: snapshot.members?.[0]?.name,
    email: snapshot.members?.[0]?.email,
  })

  useNestoraStore.setState({
    settings: { ...empty.settings, ...snapshot.settings },
    members: snapshot.members ?? empty.members,
    accounts: snapshot.accounts ?? empty.accounts,
    transactions: snapshot.transactions ?? empty.transactions,
    budgets: snapshot.budgets ?? empty.budgets,
    cashClosings: snapshot.cashClosings ?? empty.cashClosings,
    recurringExpenses: snapshot.recurringExpenses ?? empty.recurringExpenses,
    bankConnections: snapshot.bankConnections ?? empty.bankConnections,
    statementLines: snapshot.statementLines ?? empty.statementLines,
    subscriptions: snapshot.subscriptions ?? empty.subscriptions,
    debts: snapshot.debts ?? empty.debts,
    goals: snapshot.goals ?? empty.goals,
    documents: snapshot.documents ?? empty.documents,
    assets: snapshot.assets ?? empty.assets,
    insurances: snapshot.insurances ?? empty.insurances,
    inventory: snapshot.inventory ?? empty.inventory,
    maintenance: snapshot.maintenance ?? empty.maintenance,
    events: snapshot.events ?? empty.events,
    tasks: snapshot.tasks ?? empty.tasks,
    shopping: snapshot.shopping ?? empty.shopping,
    inbox: snapshot.inbox ?? empty.inbox,
    trustedContacts: snapshot.trustedContacts ?? empty.trustedContacts,
    emergencyChecklist: snapshot.emergencyChecklist ?? empty.emergencyChecklist,
    legacyItems: snapshot.legacyItems ?? empty.legacyItems,
    activity: snapshot.activity ?? empty.activity,
    insights: buildHouseholdInsights({
      accounts: snapshot.accounts ?? empty.accounts,
      transactions: snapshot.transactions ?? empty.transactions,
      documents: snapshot.documents ?? empty.documents,
      subscriptions: snapshot.subscriptions ?? empty.subscriptions,
      goals: snapshot.goals ?? empty.goals,
      insights: snapshot.insights ?? empty.insights,
    }),
    twinScenarios: snapshot.twinScenarios?.length ? snapshot.twinScenarios : TWIN_PRESETS,
    tickets: snapshot.tickets ?? empty.tickets,
    auditLogs: snapshot.auditLogs ?? empty.auditLogs,
    featureFlags: snapshot.featureFlags ?? empty.featureFlags,
  })

  const next = useNestoraStore.getState()
  if (next.settings.language) {
    void import('@/i18n').then((mod) => {
      void mod.default.changeLanguage(next.settings.language)
    })
  }
  next.generateRecurringExpenses()
  next.ensureBankConnections()
}

export function applyEmptyHousehold(input?: { familyName?: string; ownerName?: string; email?: string }) {
  applyHouseholdSnapshot(createEmptyHouseholdSnapshot(input))
}
