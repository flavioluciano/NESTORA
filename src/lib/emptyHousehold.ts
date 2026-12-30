import { DEFAULT_DASHBOARD_WIDGETS } from '@/data/mockData'
import { TWIN_PRESETS } from '@/lib/twinPresets'
import type { HouseholdSnapshot } from '@/lib/householdSnapshot'
import type { AppSettings, FamilyMember } from '@/types'

export const EMPTY_FEATURE_FLAGS = [
  { key: 'document_intelligence_v2', label: 'Document Intelligence v2 (split view)', enabled: true },
  { key: 'family_twin_monte_carlo', label: 'Family Twin advanced resilience curve', enabled: true },
  { key: 'life_graph_export', label: 'Life Graph PNG/SVG export (beta)', enabled: false },
  { key: 'open_banking_sandbox', label: 'Open Banking sandbox preview', enabled: false },
  { key: 'digital_legacy_vault', label: 'Digital Legacy release prototype', enabled: true },
]

export function createEmptySettings(familyName = 'Família'): AppSettings {
  return {
    language: 'pt-BR',
    primaryCurrency: 'EUR',
    country: 'IE',
    billingMarket: 'IE',
    timezone: 'Europe/Dublin',
    theme: 'light',
    privacyMode: false,
    onboardingCompleted: false,
    familyName,
    activePeriod: '2026-12',
    notifications: {
      bills: true,
      documents: true,
      budgets: true,
      intelligence: true,
      familyEvents: true,
    },
    dashboardWidgets: DEFAULT_DASHBOARD_WIDGETS,
    currentPlan: 'free',
    billingCycle: 'monthly',
  }
}

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function createOwnerMember(ownerName: string, email?: string): FamilyMember {
  const name = ownerName.trim() || 'Titular'
  return {
    id: 'mem_owner',
    name,
    nickname: name.split(/\s+/)[0] || name,
    role: 'owner',
    relationship: 'partner',
    email,
    birthday: '',
    avatarColor: '#21483C',
    initials: initialsFromName(name),
    permissions: {
      viewFinances: true,
      editFinances: true,
      viewDocuments: true,
      uploadDocuments: true,
      viewEmergency: true,
      manageMembers: true,
    },
  }
}

export function createEmptyHouseholdSnapshot(input?: {
  familyName?: string
  ownerName?: string
  email?: string
}): HouseholdSnapshot {
  const familyName = input?.familyName?.trim() || 'Família'
  const ownerName = input?.ownerName?.trim() || familyName
  return {
    settings: createEmptySettings(familyName),
    members: input?.ownerName || input?.email ? [createOwnerMember(ownerName, input?.email)] : [],
    accounts: [],
    transactions: [],
    budgets: [],
    cashClosings: [],
    recurringExpenses: [],
    bankConnections: [],
    statementLines: [],
    subscriptions: [],
    debts: [],
    goals: [],
    documents: [],
    assets: [],
    insurances: [],
    inventory: [],
    maintenance: [],
    events: [],
    tasks: [],
    shopping: [],
    inbox: [],
    trustedContacts: [],
    emergencyChecklist: [],
    legacyItems: [],
    activity: [],
    insights: [],
    twinScenarios: TWIN_PRESETS,
    tickets: [],
    auditLogs: [],
    featureFlags: EMPTY_FEATURE_FLAGS,
  }
}

export function isDemoHouseholdSnapshot(value: unknown) {
  if (!value || typeof value !== 'object') return false
  const payload = value as {
    settings?: { familyName?: string }
    members?: Array<{ id?: string; name?: string }>
  }
  const familyName = payload.settings?.familyName || ''
  const members = payload.members || []
  return (
    familyName.includes('Vasconcelos') ||
    members.some((member) => member.id === 'mem_rafael' || (member.name || '').includes('Vasconcelos'))
  )
}
