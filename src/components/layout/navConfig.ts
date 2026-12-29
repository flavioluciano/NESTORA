import {
  Activity,
  Archive,
  ArrowLeftRight,
  Bot,
  Building2,
  CalendarDays,
  Car,
  CheckSquare,
  ClipboardCheck,
  Compass,
  CreditCard,
  FileCheck2,
  FileClock,
  FileSignature,
  FileText,
  FolderOpen,
  GitBranch,
  HelpCircle,
  Home,
  Inbox,
  Landmark,
  Layers,
  LayoutGrid,
  LifeBuoy,
  Lock,
  PieChart,
  Receipt,
  Repeat,
  Scale,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Store,
  Target,
  TrendingUp,
  UserCog,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react'
import type React from 'react'

export interface NavItemConfig {
  id: string
  labelKey: string
  path: string
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>
  badge?: string
}

export interface NavGroupConfig {
  id: string
  labelKey: string
  accent: string
  items: NavItemConfig[]
}

export const NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'overview',
    labelKey: 'navGroups.overview',
    accent: '#0F766E',
    items: [
      { id: 'home', labelKey: 'nav.home', path: '/', icon: Home },
      { id: 'intelligenceCenter', labelKey: 'nav.intelligenceCenter', path: '/intelligence', icon: Sparkles },
      { id: 'timeline', labelKey: 'nav.timeline', path: '/timeline', icon: Activity },
      { id: 'inbox', labelKey: 'nav.inbox', path: '/inbox', icon: Inbox },
    ],
  },
  {
    id: 'finances',
    labelKey: 'navGroups.finances',
    accent: '#2563EB',
    items: [
      { id: 'financesOverview', labelKey: 'nav.financesOverview', path: '/finances', icon: Wallet },
      { id: 'transactions', labelKey: 'nav.transactions', path: '/finances/transactions', icon: ArrowLeftRight },
      { id: 'accounts', labelKey: 'nav.accounts', path: '/finances/accounts', icon: CreditCard },
      { id: 'banks', labelKey: 'nav.banks', path: '/finances/banks', icon: Landmark },
      { id: 'budget', labelKey: 'nav.budget', path: '/finances/budget', icon: PieChart },
      { id: 'closings', labelKey: 'nav.closings', path: '/finances/closings', icon: ClipboardCheck },
      { id: 'bills', labelKey: 'nav.bills', path: '/finances/bills', icon: Receipt },
      { id: 'subscriptions', labelKey: 'nav.subscriptions', path: '/finances/subscriptions', icon: Repeat },
      { id: 'debts', labelKey: 'nav.debts', path: '/finances/debts', icon: Scale },
      { id: 'reports', labelKey: 'nav.reports', path: '/finances/reports', icon: TrendingUp },
    ],
  },
  {
    id: 'family',
    labelKey: 'navGroups.family',
    accent: '#EA580C',
    items: [
      { id: 'members', labelKey: 'nav.members', path: '/family/members', icon: Users },
      { id: 'calendar', labelKey: 'nav.calendar', path: '/family/calendar', icon: CalendarDays },
      { id: 'tasks', labelKey: 'nav.tasks', path: '/family/tasks', icon: CheckSquare },
      { id: 'shopping', labelKey: 'nav.shopping', path: '/family/shopping', icon: ShoppingCart },
      { id: 'irishMarkets', labelKey: 'nav.irishMarkets', path: '/family/markets', icon: Store, badge: 'LIVE' },
      { id: 'goals', labelKey: 'nav.goals', path: '/family/goals', icon: Target },
    ],
  },
  {
    id: 'assets',
    labelKey: 'navGroups.assets',
    accent: '#D97706',
    items: [
      { id: 'assetsOverview', labelKey: 'nav.assetsOverview', path: '/assets', icon: Landmark },
      { id: 'properties', labelKey: 'nav.properties', path: '/assets/properties', icon: Building2 },
      { id: 'vehicles', labelKey: 'nav.vehicles', path: '/assets/vehicles', icon: Car },
      { id: 'insurance', labelKey: 'nav.insurance', path: '/assets/insurance', icon: ShieldCheck },
      { id: 'inventory', labelKey: 'nav.inventory', path: '/assets/inventory', icon: Archive },
      { id: 'maintenance', labelKey: 'nav.maintenance', path: '/assets/maintenance', icon: Wrench },
    ],
  },
  {
    id: 'documents',
    labelKey: 'navGroups.documents',
    accent: '#0891B2',
    items: [
      { id: 'vault', labelKey: 'nav.vault', path: '/documents/vault', icon: FolderOpen },
      { id: 'docIntelligence', labelKey: 'nav.docIntelligence', path: '/documents/intelligence', icon: FileCheck2, badge: 'AI' },
      { id: 'contracts', labelKey: 'nav.contracts', path: '/documents/contracts', icon: FileSignature },
      { id: 'sharedDocs', labelKey: 'nav.sharedDocs', path: '/documents/shared', icon: FileText },
      { id: 'expirations', labelKey: 'nav.expirations', path: '/documents/expirations', icon: FileClock },
    ],
  },
  {
    id: 'intelligence',
    labelKey: 'navGroups.intelligence',
    accent: '#7C3AED',
    items: [
      { id: 'familyTwin', labelKey: 'nav.familyTwin', path: '/intelligence/twin', icon: SlidersHorizontal },
      { id: 'lifeGraph', labelKey: 'nav.lifeGraph', path: '/intelligence/graph', icon: GitBranch },
      { id: 'futureTimeline', labelKey: 'nav.futureTimeline', path: '/intelligence/future', icon: Compass },
      { id: 'savingsOpps', labelKey: 'nav.savingsOpps', path: '/intelligence/savings', icon: Layers },
      { id: 'aiAssistant', labelKey: 'nav.aiAssistant', path: '/intelligence/assistant', icon: Bot },
    ],
  },
  {
    id: 'protection',
    labelKey: 'navGroups.protection',
    accent: '#E11D48',
    items: [
      { id: 'emergency', labelKey: 'nav.emergency', path: '/protection/emergency', icon: ShieldAlert },
      { id: 'legacy', labelKey: 'nav.legacy', path: '/protection/legacy', icon: Shield },
      { id: 'trustedContacts', labelKey: 'nav.trustedContacts', path: '/protection/contacts', icon: LifeBuoy },
    ],
  },
  {
    id: 'account',
    labelKey: 'navGroups.account',
    accent: '#4F46E5',
    items: [
      { id: 'settings', labelKey: 'nav.settings', path: '/settings', icon: Settings },
      { id: 'plan', labelKey: 'nav.plan', path: '/settings/plan', icon: LayoutGrid },
      { id: 'security', labelKey: 'nav.security', path: '/settings/security', icon: Lock },
      { id: 'help', labelKey: 'nav.help', path: '/help', icon: HelpCircle },
      { id: 'admin', labelKey: 'nav.admin', path: '/admin', icon: UserCog },
    ],
  },
]

export const FLAT_NAV_ITEMS = NAV_GROUPS.flatMap((g) =>
  g.items.map((item) => ({ ...item, groupLabelKey: g.labelKey }))
)
