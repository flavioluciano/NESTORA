import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider } from '@/auth/AuthProvider'
import { RequireAuth } from '@/auth/RequireAuth'
import { RequireFamilyApp } from '@/auth/RequireFamilyApp'
import { RequireSuperAdmin } from '@/auth/RequireSuperAdmin'
import { ConfirmProvider } from '@/components/ui/ConfirmDialog'
import { AppErrorBoundary } from '@/components/AppErrorBoundary'
import { InstallPrompt } from '@/components/InstallPrompt'
import { AppShell } from '@/components/layout/AppShell'
import { AuthPage } from '@/pages/auth/AuthPage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { TimelinePage } from '@/pages/timeline/TimelinePage'
import { InboxPage } from '@/pages/inbox/InboxPage'
import { FinancesOverviewPage } from '@/pages/finances/FinancesOverviewPage'
import { TransactionsPage } from '@/pages/finances/TransactionsPage'
import { AccountsPage } from '@/pages/finances/AccountsPage'
import { BankClosePage } from '@/pages/finances/BankClosePage'
import { BudgetPage } from '@/pages/finances/BudgetPage'
import { CashClosingsPage } from '@/pages/finances/CashClosingsPage'
import { SubscriptionsPage } from '@/pages/finances/SubscriptionsPage'
import { DebtsPage } from '@/pages/finances/DebtsPage'
import { ReportsPage } from '@/pages/finances/ReportsPage'
import { MembersPage } from '@/pages/family/MembersPage'
import { CalendarPage } from '@/pages/family/CalendarPage'
import { ShoppingListPage, TasksPage } from '@/pages/family/TasksAndShoppingPage'
import { IrishMarketsPage } from '@/pages/family/IrishMarketsPage'
import { GoalsPage } from '@/pages/family/GoalsPage'
import { AssetsPage } from '@/pages/assets/AssetsPage'
import { DocumentVaultPage } from '@/pages/documents/DocumentVaultPage'
import { DocumentIntelligencePage } from '@/pages/documents/DocumentIntelligencePage'
import { IntelligencePage } from '@/pages/intelligence/IntelligencePage'
import { FamilyTwinPage } from '@/pages/intelligence/FamilyTwinPage'
import { LifeGraphPage } from '@/pages/intelligence/LifeGraphPage'
import { FutureTimelinePage } from '@/pages/intelligence/FutureTimelinePage'
import { ProtectionPage } from '@/pages/protection/ProtectionPage'
import { SettingsPage } from '@/pages/settings/SettingsPage'
import { PlansPage } from '@/pages/settings/PlansPage'
import { HelpPage } from '@/pages/help/HelpPage'
import { SuperAdminPage } from '@/pages/admin/SuperAdminPage'
import { AdminShell } from '@/pages/admin/AdminShell'
import { OnboardingPage } from '@/pages/onboarding/OnboardingPage'

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppErrorBoundary>
        <ConfirmProvider>
          <Toaster position="bottom-right" richColors closeButton mobileOffset={{ bottom: 88 }} />
          <InstallPrompt />
          <Routes>
            <Route path="/login" element={<AuthPage />} />
            <Route
              path="/onboarding"
              element={
                <RequireAuth>
                  <RequireFamilyApp>
                    <OnboardingPage />
                  </RequireFamilyApp>
                </RequireAuth>
              }
            />
            <Route
              path="/admin"
              element={
                <RequireAuth>
                  <RequireSuperAdmin>
                    <AdminShell />
                  </RequireSuperAdmin>
                </RequireAuth>
              }
            >
              <Route index element={<SuperAdminPage />} />
            </Route>
            <Route
              element={
                <RequireAuth>
                  <RequireFamilyApp>
                    <AppShell />
                  </RequireFamilyApp>
                </RequireAuth>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="/intelligence" element={<IntelligencePage defaultTab="insights" />} />
              <Route path="/intelligence/assistant" element={<IntelligencePage defaultTab="assistant" />} />
              <Route path="/intelligence/savings" element={<IntelligencePage savingsOnly />} />
              <Route path="/intelligence/twin" element={<FamilyTwinPage />} />
              <Route path="/intelligence/graph" element={<LifeGraphPage />} />
              <Route path="/intelligence/future" element={<FutureTimelinePage />} />
              <Route path="/timeline" element={<TimelinePage />} />
              <Route path="/inbox" element={<InboxPage />} />

              <Route path="/finances" element={<FinancesOverviewPage />} />
              <Route path="/finances/transactions" element={<TransactionsPage />} />
              <Route path="/finances/bills" element={<TransactionsPage billsOnly />} />
              <Route path="/finances/accounts" element={<AccountsPage />} />
              <Route path="/finances/banks" element={<BankClosePage />} />
              <Route path="/finances/budget" element={<BudgetPage />} />
              <Route path="/finances/closings" element={<CashClosingsPage />} />
              <Route path="/finances/subscriptions" element={<SubscriptionsPage />} />
              <Route path="/finances/debts" element={<DebtsPage />} />
              <Route path="/finances/reports" element={<ReportsPage />} />

              <Route path="/family/members" element={<MembersPage />} />
              <Route path="/family/calendar" element={<CalendarPage />} />
              <Route path="/family/tasks" element={<TasksPage />} />
              <Route path="/family/shopping" element={<ShoppingListPage />} />
              <Route path="/family/markets" element={<IrishMarketsPage />} />
              <Route path="/family/goals" element={<GoalsPage />} />

              <Route path="/assets" element={<AssetsPage section="all" />} />
              <Route path="/assets/properties" element={<AssetsPage section="property" />} />
              <Route path="/assets/vehicles" element={<AssetsPage section="vehicle" />} />
              <Route path="/assets/insurance" element={<AssetsPage section="insurance" />} />
              <Route path="/assets/inventory" element={<AssetsPage section="inventory" />} />
              <Route path="/assets/maintenance" element={<AssetsPage section="maintenance" />} />

              <Route path="/documents/vault" element={<DocumentVaultPage mode="all" />} />
              <Route path="/documents/intelligence" element={<DocumentIntelligencePage />} />
              <Route path="/documents/contracts" element={<DocumentVaultPage mode="contracts" />} />
              <Route path="/documents/shared" element={<DocumentVaultPage mode="shared" />} />
              <Route path="/documents/expirations" element={<DocumentVaultPage mode="expirations" />} />

              <Route path="/protection/emergency" element={<ProtectionPage section="emergency" />} />
              <Route path="/protection/legacy" element={<ProtectionPage section="legacy" />} />
              <Route path="/protection/contacts" element={<ProtectionPage section="contacts" />} />

              <Route path="/settings" element={<SettingsPage mode="general" />} />
              <Route path="/settings/plan" element={<PlansPage />} />
              <Route path="/settings/security" element={<SettingsPage mode="security" />} />
              <Route path="/help" element={<HelpPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </ConfirmProvider>
        </AppErrorBoundary>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
