export type Language = 'pt-BR' | 'en-IE'
export type Currency = 'EUR' | 'BRL'
export type Country = 'IE' | 'BR'
export type BillingMarket = 'IE' | 'BR'
export type ThemeMode = 'light' | 'dark' | 'system'

export interface AppSettings {
  language: Language
  primaryCurrency: Currency
  country: Country
  billingMarket: BillingMarket
  timezone: string
  theme: ThemeMode
  privacyMode: boolean
  onboardingCompleted: boolean
  familyName: string
  activePeriod: string // 'YYYY-MM'
  notifications: {
    bills: boolean
    documents: boolean
    budgets: boolean
    intelligence: boolean
    familyEvents: boolean
  }
  dashboardWidgets: DashboardWidgetConfig[]
  currentPlan: PlanId
  billingCycle: 'monthly' | 'annual'
}

export type PlanId = 'free' | 'plus' | 'pro'

export interface DashboardWidgetConfig {
  id: string
  visible: boolean
  order: number
}

export type MemberRole = 'owner' | 'admin' | 'adult' | 'restricted' | 'child'

export interface MemberPermissions {
  viewFinances: boolean
  editFinances: boolean
  viewDocuments: boolean
  uploadDocuments: boolean
  viewEmergency: boolean
  manageMembers: boolean
}

export interface FamilyMember {
  id: string
  name: string
  nickname: string
  role: MemberRole
  relationship: string
  email?: string
  birthday: string // YYYY-MM-DD
  avatarColor: string
  initials: string
  occupation?: string
  monthlyIncome?: number
  incomeCurrency?: Currency
  permissions: MemberPermissions
  notes?: string
}

export type AccountType = 'checking' | 'savings' | 'cash' | 'credit_card' | 'investment'

export interface FinancialAccount {
  id: string
  name: string
  institution: string
  type: AccountType
  currency: Currency
  balance: number // in account's native currency (negative for credit card balance owed)
  creditLimit?: number
  ownerId: string
  lastFour: string
  color: string
  isShared: boolean
  ibanOrAgency?: string
}

export type TransactionType = 'income' | 'expense' | 'transfer'
export type PaymentStatus = 'paid' | 'pending' | 'scheduled' | 'overdue'
export type RecurrenceType = 'none' | 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'semiannual' | 'annual'
export type RecurrenceFrequency = Exclude<RecurrenceType, 'none'>

export type BudgetCategoryId =
  | 'housing'
  | 'groceries'
  | 'utilities'
  | 'transportation'
  | 'education'
  | 'healthcare'
  | 'entertainment'
  | 'children'
  | 'shopping'
  | 'travel'
  | 'savings'
  | 'income'
  | 'insurance'
  | 'subscriptions'
  | 'other'

export interface Transaction {
  id: string
  description: string
  amount: number // positive number
  currency: Currency
  type: TransactionType
  category: BudgetCategoryId
  subcategory?: string
  accountId: string
  toAccountId?: string
  date: string // YYYY-MM-DD
  memberId: string
  recurrence: RecurrenceType
  status: PaymentStatus
  isShared: boolean
  notes?: string
  attachments?: string[]
  installment?: { current: number; total: number }
  split?: { memberId: string; percentage: number }[]
  reconciled?: boolean
  assetId?: string
  recurringExpenseId?: string
  balanceApplied?: boolean
}

export interface RecurringExpense {
  id: string
  description: string
  amount: number
  currency: Currency
  category: BudgetCategoryId
  accountId: string
  memberId: string
  startDate: string
  endDate?: string
  frequency: RecurrenceFrequency
  totalInstallments?: number // omitted = forever
  status: 'active' | 'paused'
  isShared: boolean
  notes?: string
  assetId?: string
  skippedDates?: string[]
}

export interface Budget {
  id: string
  category: BudgetCategoryId
  limit: number // in primary currency (or budget currency)
  currency: Currency
  rollover: boolean
  alertThreshold: number // 0-100
  period: string // 'YYYY-MM'
  notes?: string
}

export type CashClosingKind = 'weekly' | 'monthly'

export interface CashClosing {
  id: string // weekly:YYYY-MM-DD (Monday) or monthly:YYYY-MM
  kind: CashClosingKind
  periodStart: string
  periodEnd: string
  closedAt: string
  closedBy: string
}

export type BankProvider = 'aib' | 'boi'
export type BankConnectionStatus = 'needs_statement' | 'imported'
export type StatementLineStatus = 'unmatched' | 'matched' | 'imported' | 'transfer' | 'waiting_pair' | 'ignored'

export interface BankConnection {
  id: string
  provider: BankProvider
  accountId: string
  status: BankConnectionStatus
  lastImportedAt?: string
  lastStatementBalance?: number
  lastStatementDate?: string
  lastSourceLabel?: string
}

export interface StatementLine {
  id: string
  connectionId: string
  accountId: string
  date: string
  description: string
  amount: number // signed: credit +, debit -
  balance?: number
  status: StatementLineStatus
  matchedTransactionId?: string
  suggestedType: TransactionType
  suggestedCategory: BudgetCategoryId
  suggestedToAccountId?: string
  transferPairId?: string
  sourceLabel?: string
}

export interface SubscriptionItem {
  id: string
  name: string
  provider: string
  category: BudgetCategoryId
  amount: number
  currency: Currency
  cycle: 'monthly' | 'annual'
  nextBillingDate: string
  accountId: string
  memberId: string
  status: 'active' | 'paused' | 'cancel_candidate'
  logoInitials: string
  color: string
  notes?: string
}

export interface DebtItem {
  id: string
  name: string
  lender: string
  type: 'mortgage' | 'auto_loan' | 'personal_loan' | 'student_loan' | 'credit_installment'
  originalAmount: number
  remainingBalance: number
  currency: Currency
  interestRate: number // annual %
  monthlyPayment: number
  nextDueDate: string
  endDate: string
  assetId?: string
}

export interface FinancialGoal {
  id: string
  title: string
  category: 'holiday' | 'emergency' | 'home' | 'car' | 'education' | 'debt_free' | 'retirement'
  targetAmount: number
  currentAmount: number
  currency: Currency
  targetDate: string
  monthlyContribution: number
  contributors: { memberId: string; amount: number }[]
  history: { date: string; amount: number; memberId: string }[]
  color: string
  icon: string
  notes?: string
}

export type DocumentCategory =
  | 'identification'
  | 'passports'
  | 'birth_certificates'
  | 'residency'
  | 'employment'
  | 'payslips'
  | 'bank_statements'
  | 'rental_agreements'
  | 'property'
  | 'vehicle'
  | 'insurance'
  | 'medical'
  | 'education'
  | 'tax'
  | 'receipts'
  | 'warranties'
  | 'other'

export interface DocumentVersion {
  version: number
  date: string
  uploadedBy: string
  note: string
}

export interface DocumentExtractedData {
  documentType: string
  companyName: string
  contractValue?: number
  currency?: Currency
  startDate?: string
  expirationDate?: string
  paymentFrequency?: string
  renewalConditions?: string
  relatedMemberId?: string
  relatedAssetId?: string
  confidence: number
  summary: string
}

export interface FamilyDocument {
  id: string
  title: string
  fileName: string
  fileType: 'pdf' | 'image' | 'doc'
  fileSizeKB: number
  category: DocumentCategory
  uploadDate: string
  expirationDate?: string
  memberId?: string
  assetId?: string
  tags: string[]
  isFavorite: boolean
  isContract?: boolean
  sharedWith: string[]
  lastViewed?: string
  versions: DocumentVersion[]
  extracted?: DocumentExtractedData
  previewColor: string
  storagePath?: string
  localPreviewUrl?: string // session-only preview or signed URL
  notes?: string
}

export type AssetType = 'property' | 'vehicle' | 'investment' | 'personal'

export interface AssetItem {
  id: string
  name: string
  type: AssetType
  currentValue: number
  purchaseValue: number
  currency: Currency
  purchaseDate: string
  outstandingDebt: number
  monthlyExpense: number
  locationOrPlate?: string
  insurer?: string
  insurancePolicyId?: string
  relatedMemberIds: string[]
  valueHistory: { period: string; value: number }[]
  notes?: string
  specs: Record<string, string>
}

export interface InsurancePolicy {
  id: string
  name: string
  provider: string
  type: 'home' | 'auto' | 'health' | 'life' | 'travel' | 'contents'
  policyNumber: string
  premium: number
  currency: Currency
  cycle: 'monthly' | 'annual'
  coverageAmount: number
  startDate: string
  renewalDate: string
  assetId?: string
  memberIds: string[]
  status: 'active' | 'expiring_soon' | 'under_review'
  documentId?: string
  notes?: string
}

export interface InventoryItem {
  id: string
  name: string
  category: 'appliance' | 'furniture' | 'electronics' | 'other'
  room: string
  brand: string
  serialNumber?: string
  purchaseDate: string
  purchasePrice: number
  currency: Currency
  warrantyExpiration?: string
  maintenanceSchedule?: string
  lastMaintenance?: string
  nextMaintenance?: string
  serviceProvider?: string
  assetId?: string
  documentId?: string
  notes?: string
}

export interface MaintenanceRecord {
  id: string
  title: string
  targetType: 'property' | 'vehicle' | 'appliance'
  targetId: string
  provider: string
  scheduledDate: string
  completedDate?: string
  cost: number
  currency: Currency
  status: 'scheduled' | 'completed' | 'overdue'
  notes?: string
}

export interface CalendarEvent {
  id: string
  title: string
  date: string // YYYY-MM-DD
  time?: string
  type: 'bill' | 'document' | 'birthday' | 'appointment' | 'task' | 'renewal' | 'holiday' | 'goal' | 'maintenance'
  memberIds: string[]
  recurrence: RecurrenceType
  relatedEntity?: { type: 'transaction' | 'document' | 'asset' | 'goal' | 'insurance'; id: string }
  amount?: number
  currency?: Currency
  notes?: string
}

export interface FamilyTask {
  id: string
  title: string
  assigneeId: string
  dueDate: string
  priority: 'low' | 'medium' | 'high'
  status: 'todo' | 'in_progress' | 'done'
  category: string
  notes?: string
}

export interface ShoppingItem {
  id: string
  name: string
  quantity: string
  category: 'produce' | 'dairy' | 'pantry' | 'household' | 'kids' | 'pharmacy' | 'other'
  estimatedPrice?: number
  currency: Currency
  checked: boolean
  addedBy: string
}

export interface InboxItem {
  id: string
  title: string
  kind: 'document' | 'receipt' | 'note' | 'photo' | 'expense' | 'task' | 'contract' | 'reminder'
  createdAt: string
  suggestedDestination: string
  suggestedCategory?: string
  amount?: number
  currency?: Currency
  status: 'pending' | 'processed' | 'dismissed'
  notes?: string
}

export interface TrustedContact {
  id: string
  name: string
  relationship: string
  phone: string
  email: string
  country: string
  accessLevel: 'emergency_only' | 'executor' | 'medical_proxy' | 'financial_contact'
  notes?: string
}

export interface EmergencyChecklistItem {
  id: string
  title: string
  category: 'documents' | 'insurance' | 'home' | 'digital' | 'medical'
  completed: boolean
  responsibleId: string
  locationHint: string
}

export interface DigitalLegacyItem {
  id: string
  serviceName: string
  category: 'banking' | 'cloud' | 'email' | 'social' | 'utilities' | 'investments' | 'other'
  accountIdentifier: string // non-sensitive identifier only (no passwords!)
  instruction: string
  designatedContactId: string
  documentLocation?: string
  status: 'documented' | 'needs_review'
}

export interface FamilyActivity {
  id: string
  actorId: string
  actionKey: string
  targetLabel: string
  timestamp: string
  module: 'finances' | 'documents' | 'family' | 'assets' | 'intelligence' | 'protection'
}

export interface IntelligenceInsight {
  id: string
  type: 'opportunity' | 'saving' | 'risk' | 'renewal' | 'anomaly' | 'missing_doc' | 'budget' | 'goal'
  titleKey: string
  summaryKey: string
  titlePt: string
  titleEn: string
  summaryPt: string
  summaryEn: string
  impactAmount?: number
  currency?: Currency
  priority: 'high' | 'medium' | 'low'
  actionRoute: string
  actionLabelPt: string
  actionLabelEn: string
  dismissed?: boolean
}

export interface TwinScenario {
  id: string
  presetKey: string
  namePt: string
  nameEn: string
  type:
    | 'buy_house'
    | 'buy_car'
    | 'change_job'
    | 'lose_income'
    | 'increase_rent'
    | 'new_child'
    | 'take_loan'
    | 'pay_debt'
    | 'holiday'
    | 'relocate'
    | 'boost_savings'
    | 'unexpected_expense'
  oneTimeCost: number
  monthlyIncomeDelta: number
  monthlyExpenseDelta: number
  monthlySavingsDelta: number
  debtDelta: number
  currency: Currency
  horizonMonths: 12 | 24 | 60
  notes?: string
}

export interface AuditLogEntry {
  id: string
  timestamp: string
  actor: string
  action: string
  scope: string
  status: 'ok' | 'warning'
}

export interface SupportTicket {
  id: string
  workspace: string
  subject: string
  market: BillingMarket
  priority: 'low' | 'medium' | 'high'
  status: 'open' | 'in_progress' | 'resolved'
  createdAt: string
}
