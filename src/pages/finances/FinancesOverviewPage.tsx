import React from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, ClipboardCheck, CreditCard, Landmark, PieChart, Receipt, Repeat, Scale, TrendingUp, ArrowLeftRight } from 'lucide-react'
import { Button, Card, CardDescription, CardTitle, Money, PageHeader, ProgressBar } from '@/components/ui/primitives'
import { useFamilyMetrics } from '@/hooks/useFamilyMetrics'
import { useNestoraStore } from '@/store/useNestoraStore'

export function FinancesOverviewPage() {
  const { t } = useTranslation()
  const { accounts, debts, subscriptions, budgets, cashClosings, transactions } = useNestoraStore()
  const metrics = useFamilyMetrics()
  const primary = metrics.primary
  const pendingBills = (transactions ?? []).filter((tx) => tx.type === 'expense' && tx.status !== 'paid').length

  const links = [
    { to: '/finances/transactions', title: t('nav.transactions'), desc: t('finances.ledgerCardSub'), icon: ArrowLeftRight },
    { to: '/finances/bills', title: t('nav.bills'), desc: t('finances.billsCardSub', { count: pendingBills }), icon: Receipt },
    { to: '/finances/accounts', title: t('nav.accounts'), desc: t('finances.accountsCardSub', { count: accounts.length }), icon: CreditCard },
    { to: '/finances/banks', title: t('nav.banks'), desc: t('finances.banksSub'), icon: Landmark },
    { to: '/finances/budget', title: t('nav.budget'), desc: t('finances.budgetCardSub', { count: budgets.length }), icon: PieChart },
    { to: '/finances/closings', title: t('nav.closings'), desc: `${(cashClosings ?? []).filter((c) => c.kind === 'weekly').length} ${t('finances.weeklyClosingsCount')}`, icon: ClipboardCheck },
    { to: '/finances/subscriptions', title: t('nav.subscriptions'), desc: t('finances.subscriptionsCardSub', { count: subscriptions.length }), icon: Repeat },
    { to: '/finances/debts', title: t('nav.debts'), desc: t('finances.debtsCardSub', { count: debts.length }), icon: Scale },
    { to: '/finances/reports', title: t('nav.reports'), desc: t('finances.reportsCardSub'), icon: TrendingUp },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.finances')}
        title={t('nav.financesOverview')}
        description={t('finances.financesOverviewSub')}
        actions={
          <>
            <Link to="/finances/bills"><Button size="sm" variant="outline">{t('nav.bills')}</Button></Link>
            <Link to="/finances/closings"><Button size="sm">{t('finances.closeCurrentWeek')}</Button></Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-[11.5px] text-[var(--muted-fg)]">{t('dashboard.netWorth')}</p>
          <p className="mt-1.5 text-[24px] font-semibold"><Money amount={metrics.netWorth} currency={primary} decimals={0} /></p>
        </Card>
        <Card className="p-5">
          <p className="text-[11.5px] text-[var(--muted-fg)]">{t('dashboard.monthlyIncome')}</p>
          <p className="mt-1.5 text-[24px] font-semibold text-[#2C6E58] dark:text-[#7CD0B0]"><Money amount={metrics.monthlyIncome} currency={primary} decimals={0} /></p>
        </Card>
        <Card className="p-5">
          <p className="text-[11.5px] text-[var(--muted-fg)]">{t('dashboard.monthlyExpenses')}</p>
          <p className="mt-1.5 text-[24px] font-semibold"><Money amount={metrics.monthlyExpenses} currency={primary} decimals={0} /></p>
        </Card>
        <Card className="p-5">
          <p className="text-[11.5px] text-[var(--muted-fg)]">{t('finances.savingsRate')}</p>
          <p className="mt-1.5 text-[24px] font-semibold text-[#21483C] dark:text-[#91AD9C] tabular-nums">
            {metrics.savingsRate.toFixed(1)}%
          </p>
          <ProgressBar value={metrics.savingsRate} max={40} className="mt-2" />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((item) => {
          const Icon = item.icon
          return (
            <Link key={item.to} to={item.to}>
              <Card className="group h-full p-5 transition hover:border-[#21483C]/40 hover:shadow-[var(--shadow-card)]">
                <div className="flex items-start justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#21483C]/10 text-[#21483C] dark:bg-[#91AD9C]/15 dark:text-[#CBE0D2]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-[var(--muted-fg)] transition group-hover:translate-x-0.5 group-hover:text-[var(--fg)]" />
                </div>
                <CardTitle className="mt-4">{item.title}</CardTitle>
                <CardDescription className="mt-1">{item.desc}</CardDescription>
              </Card>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
