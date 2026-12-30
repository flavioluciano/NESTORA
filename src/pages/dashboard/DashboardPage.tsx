import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Calendar,
  Eye,
  EyeOff,
  FileClock,
  GitBranch,
  Plus,
  ShieldCheck,
  Sliders,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  MemberAvatar,
  Modal,
  ModalActions,
  Money,
  ProgressBar,
  Select,
} from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { useFamilyMetrics } from '@/hooks/useFamilyMetrics'
import { useHouseholdInsights } from '@/hooks/useHouseholdInsights'
import { convertCurrency, formatMoney, getExchangeRateLabel } from '@/lib/currency'
import { buildCashFlowHistory } from '@/lib/cashFlowHistory'
import { daysUntil, formatDate, formatPeriodLabel, formatRelativeTime } from '@/lib/format'
import { APP_TODAY, startOfWeekMonday, weeklyPeriodId } from '@/lib/cashClosing'

const PIE_COLORS = ['#0F766E', '#E07A5F', '#2563EB', '#D97706', '#7C3AED', '#E11D48', '#0891B2']

export function DashboardPage() {
  const { t } = useTranslation()
  const {
    settings,
    updateSettings,
    togglePrivacyMode,
    toggleWidgetVisibility,
    moveWidget,
    resetWidgets,
    members,
    transactions,
    goals,
    events,
    activity,
    inbox,
    cashClosings,
  } = useNestoraStore()
  const metrics = useFamilyMetrics()
  const insights = useHouseholdInsights()
  const confirm = useConfirm()
  const [customizeOpen, setCustomizeOpen] = useState(false)

  const locale = settings.language
  const primary = settings.primaryCurrency
  const fxLabel = getExchangeRateLabel('EUR', 'BRL', locale)

  const isVisible = (id: string) =>
    settings.dashboardWidgets.find((w) => w.id === id)?.visible ?? true

  const orderedWidgets = useMemo(
    () => [...settings.dashboardWidgets].sort((a, b) => a.order - b.order),
    [settings.dashboardWidgets]
  )

  const cashFlowChartData = useMemo(
    () =>
      buildCashFlowHistory(transactions, primary).map((item) => ({
        month: formatPeriodLabel(item.month, locale, settings.timezone).slice(0, 3),
        income: item.income,
        expense: item.expense,
        savings: item.savings,
        netWorth: item.netWorth,
      })),
    [transactions, locale, primary, settings.timezone]
  )

  const spendingData = useMemo(
    () =>
      Object.entries(metrics.spendingByCategory)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([category, value]) => ({
          name: t(`categories.${category}`),
          value: Math.round(value),
          category,
        })),
    [metrics.spendingByCategory, t]
  )

  const upcomingBills = useMemo(
    () =>
      transactions
        .filter((tx) => tx.type === 'expense' && (tx.status === 'pending' || tx.status === 'scheduled' || tx.status === 'overdue'))
        .sort((a, b) => (a.date > b.date ? 1 : -1))
        .slice(0, 4),
    [transactions]
  )

  const upcomingEvents = useMemo(
    () => events.slice().sort((a, b) => (a.date > b.date ? 1 : -1)).slice(0, 4),
    [events]
  )

  const recentTxs = useMemo(
    () =>
      transactions
        .filter((tx) => tx.date <= APP_TODAY)
        .slice()
        .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
        .slice(0, 6),
    [transactions]
  )
  const topInsights = useMemo(() => insights.filter((i) => !i.dismissed).slice(0, 3), [insights])
  const dueBills = useMemo(
    () => transactions.filter((tx) => tx.type === 'expense' && tx.status !== 'paid' && tx.date <= APP_TODAY),
    [transactions]
  )
  const pendingInbox = inbox.filter((item) => item.status === 'pending').length
  const weekClosed = (cashClosings ?? []).some((closing) => closing.id === weeklyPeriodId(startOfWeekMonday(APP_TODAY)))
  const hour = new Date().getHours()
  const greeting = hour < 12 ? t('dashboard.greetingMorning') : hour < 18 ? t('dashboard.greetingAfternoon') : t('dashboard.greetingEvening')
  const greetingName = members.find((member) => member.role === 'owner')?.nickname || members[0]?.nickname || settings.familyName

  const getMember = (id: string) => members.find((m) => m.id === id)

  const healthRadius = 30
  const healthCirc = 2 * Math.PI * healthRadius
  const healthOffset = healthCirc - (metrics.healthScore / 100) * healthCirc

  return (
    <div className="space-y-6">
      {/* Top editorial greeting & controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C5A476]">
            {settings.familyName} · {formatDate('2026-12-28', locale, settings.timezone, 'long')}
          </p>
          <h1 className="mt-1 font-editorial text-[34px] font-semibold leading-[1.08] tracking-[-0.02em] text-[var(--fg)] sm:text-[40px]">
            {greeting}, {greetingName}.
          </h1>
          <p className="mt-1.5 text-[13.5px] text-[var(--muted-fg)]">
            {t('dashboard.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Family avatar stack */}
          <Link
            to="/family/members"
            className="flex items-center -space-x-2 pr-1 transition hover:opacity-90"
            title={t('nav.members')}
          >
            {members.map((m) => (
              <MemberAvatar
                key={m.id}
                initials={m.initials}
                color={m.avatarColor}
                size="md"
                title={m.name}
              />
            ))}
          </Link>

          {/* Period selector */}
          <Select
            value={settings.activePeriod}
            onChange={(e) => updateSettings({ activePeriod: e.target.value })}
            className="w-auto min-w-[148px] bg-[var(--card)]"
            aria-label={t('dashboard.periodLabel')}
          >
            <option value="2026-12">{formatPeriodLabel('2026-12', locale, settings.timezone)}</option>
            <option value="2026-11">{formatPeriodLabel('2026-11', locale, settings.timezone)}</option>
            <option value="2026-10">{formatPeriodLabel('2026-10', locale, settings.timezone)}</option>
          </Select>

          <Button variant="outline" size="sm" onClick={() => setCustomizeOpen(true)}>
            <Sliders className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t('dashboard.customizeWidgets')}</span>
          </Button>
        </div>
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-fg)]">{t('dashboard.todayTitle')}</p>
            <p className="mt-1 text-[13.5px] text-[var(--fg)]">
              {t('dashboard.todayBills', { count: dueBills.length })} · {t('dashboard.todayInbox', { count: pendingInbox })}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/finances/bills">
              <Button size="sm">{t('dashboard.todayPayBills')}</Button>
            </Link>
            <Link to="/finances/closings">
              <Button size="sm" variant="outline">
                {weekClosed ? t('dashboard.todayWeekClosed') : t('dashboard.todayCloseWeek')}
              </Button>
            </Link>
            <Link to="/inbox">
              <Button size="sm" variant="ghost">{t('dashboard.todayOpenInbox')}</Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Subtle multi-currency transparency strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--card)]/70 px-3.5 py-2 text-[11.5px] text-[var(--muted-fg)]">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2C6E58]" />
          <span>
            {t('app.fxRateNotice')} <strong className="font-semibold text-[var(--fg)] tabular-nums">{fxLabel}</strong> (demo)
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span>
            {settings.language} · {settings.primaryCurrency} · {settings.country}
          </span>
          <Link to="/settings" className="font-medium text-[#21483C] hover:underline dark:text-[#91AD9C]">
            {t('nav.settings')}
          </Link>
        </div>
      </div>

      {/* Hero Net Worth + Quick Actions bento */}
      {isVisible('hero_net_worth') && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="bg-nestora-hero relative overflow-hidden rounded-3xl p-6 text-[#F7F5EF] shadow-[var(--shadow-hero)] sm:p-7 lg:col-span-8">
            <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-start">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#C5A476]">
                    {t('dashboard.netWorth')}
                  </span>
                  <button
                    onClick={togglePrivacyMode}
                    className="rounded-lg p-1 text-[#F7F5EF]/70 transition hover:bg-white/10 hover:text-[#F7F5EF] cursor-pointer"
                    aria-label={settings.privacyMode ? t('app.privacyShow') : t('app.privacyToggle')}
                  >
                    {settings.privacyMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>

                <div className="mt-2 flex flex-wrap items-baseline gap-3">
                  <span className="text-[38px] font-semibold tracking-[-0.03em] tabular-nums sm:text-[46px] leading-none">
                    <Money amount={metrics.netWorth} currency={primary} decimals={0} />
                  </span>
                  {transactions.length > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#91AD9C]/20 px-2.5 py-1 text-[11.5px] font-semibold text-[#CBE0D2]">
                      <TrendingUp className="h-3.5 w-3.5" />
                      {t('dashboard.growthBadge')}
                    </span>
                  ) : null}
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4 border-t border-white/12 pt-4 sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.08em] text-[#F7F5EF]/60">
                      {t('dashboard.totalAssets')}
                    </p>
                    <p className="mt-0.5 text-[16px] font-semibold tabular-nums">
                      <Money amount={metrics.totalAssets} currency={primary} decimals={0} />
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.08em] text-[#F7F5EF]/60">
                      {t('dashboard.totalLiabilities')}
                    </p>
                    <p className="mt-0.5 text-[16px] font-semibold tabular-nums text-[#E9C99B]">
                      <Money amount={metrics.totalLiabilities} currency={primary} decimals={0} />
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-[11px] uppercase tracking-[0.08em] text-[#F7F5EF]/60">
                      {t('dashboard.availableBalance')}
                    </p>
                    <p className="mt-0.5 text-[16px] font-semibold tabular-nums">
                      <Money amount={metrics.availableBalance} currency={primary} decimals={0} />
                    </p>
                  </div>
                </div>
              </div>

              {/* Sparkline historical evolution */}
              <div className="h-[130px] w-full md:w-[200px] xl:w-[230px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={cashFlowChartData}>
                    <defs>
                      <linearGradient id="heroGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C5A476" stopOpacity={0.42} />
                        <stop offset="95%" stopColor="#C5A476" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#17342B',
                        border: '1px solid rgba(255,255,255,0.12)',
                        borderRadius: 12,
                        color: '#F7F5EF',
                        fontSize: 12,
                      }}
                      formatter={(val: number) => [formatMoney(val, primary, locale, { decimals: 0 }), t('dashboard.netWorth')]}
                    />
                    <Area
                      type="monotone"
                      dataKey="netWorth"
                      stroke="#C5A476"
                      strokeWidth={2.2}
                      fill="url(#heroGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
                <p className="mt-1 text-right text-[10.5px] text-[#F7F5EF]/55">
                  {t('dashboard.cashFlowRange', { currency: primary })}
                </p>
              </div>
            </div>
          </div>

          {/* Financial Health Score + Quick Actions card */}
          <Card className="flex flex-col justify-between p-5 lg:col-span-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-fg)]">
                  {t('dashboard.healthScore')}
                </p>
                <p className="mt-1 text-[20px] font-semibold text-[var(--fg)]">
                  {t(
                    metrics.healthScore >= 80
                      ? 'dashboard.healthStatus'
                      : metrics.healthScore >= 60
                        ? 'dashboard.healthGood'
                        : metrics.healthScore >= 40
                          ? 'dashboard.healthWatch'
                          : 'dashboard.healthFragile'
                  )}
                </p>
                <p className="mt-1 text-[12px] text-[var(--muted-fg)]">
                  {metrics.emergencyMonths.toFixed(1)} {t('dashboard.monthsCovered')} · {metrics.savingsRate.toFixed(0)}% {t('dashboard.savingsRateLabel')}
                </p>
              </div>
              <div className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center">
                <svg className="h-[76px] w-[76px] -rotate-90" viewBox="0 0 76 76">
                  <circle cx="38" cy="38" r={healthRadius} fill="none" stroke="var(--muted)" strokeWidth="6" />
                  <circle
                    cx="38"
                    cy="38"
                    r={healthRadius}
                    fill="none"
                    stroke={
                      metrics.healthScore >= 80 ? '#059669'
                        : metrics.healthScore >= 60 ? '#2C6E58'
                          : metrics.healthScore >= 40 ? '#C5A476'
                            : '#B4533A'
                    }
                    className={metrics.healthScore >= 80 ? 'dark:stroke-[#34D399]' : undefined}
                    strokeWidth="6.5"
                    strokeLinecap="round"
                    strokeDasharray={healthCirc}
                    strokeDashoffset={healthOffset}
                  />
                </svg>
                <span className="absolute text-[19px] font-bold tabular-nums text-[var(--fg)]">
                  {metrics.healthScore}
                </span>
              </div>
            </div>

            <div className="mt-5 border-t border-[var(--border)] pt-4">
              <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--muted-fg)]">
                {t('dashboard.quickActions')}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/finances/bills"
                  className="flex items-center gap-2 rounded-xl border border-blue-200/70 bg-blue-50/70 px-3 py-2 text-[12px] font-semibold text-blue-900 transition hover:bg-blue-100/80 dark:border-blue-900/50 dark:bg-blue-950/35 dark:text-blue-200"
                >
                  <Wallet className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  {t('dashboard.actionPayBills')}
                </Link>
                <Link
                  to="/finances/closings"
                  className="flex items-center gap-2 rounded-xl border border-orange-200/70 bg-orange-50/80 px-3 py-2 text-[12px] font-semibold text-orange-900 transition hover:bg-orange-100/80 dark:border-orange-900/50 dark:bg-orange-950/35 dark:text-orange-200"
                >
                  <Calendar className="h-3.5 w-3.5 text-orange-600 dark:text-orange-400" />
                  {t('dashboard.actionCloseWeek')}
                </Link>
                <Link
                  to="/finances/banks"
                  className="flex items-center gap-2 rounded-xl border border-cyan-200/70 bg-cyan-50/70 px-3 py-2 text-[12px] font-semibold text-cyan-900 transition hover:bg-cyan-100/80 dark:border-cyan-900/50 dark:bg-cyan-950/35 dark:text-cyan-200"
                >
                  <ArrowUpRight className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
                  {t('dashboard.actionTransfer')}
                </Link>
                <Link
                  to="/finances/transactions"
                  className="flex items-center gap-2 rounded-xl border border-violet-200/70 bg-violet-50/70 px-3 py-2 text-[12px] font-semibold text-violet-900 transition hover:bg-violet-100/80 dark:border-violet-900/50 dark:bg-violet-950/35 dark:text-violet-200"
                >
                  <Plus className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                  {t('dashboard.actionAddExpense')}
                </Link>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Secondary KPI row — vibrant, distinct botanical & jewel accents */}
      {isVisible('kpi_row') && (
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <Card className="relative overflow-hidden p-4 transition hover:shadow-[var(--shadow-card)]">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11.5px] font-medium text-[var(--muted-fg)]">{t('dashboard.monthlyIncome')}</p>
                <p className="mt-1.5 text-[22px] font-bold tracking-[-0.02em] text-emerald-700 dark:text-emerald-400">
                  <Money amount={metrics.monthlyIncome} currency={primary} decimals={0} />
                </p>
                <p className="mt-1 text-[11px] text-[var(--muted-fg)]">{t('dashboard.consolidatedCurrencies')}</p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                <TrendingUp className="h-4.5 w-4.5" />
              </div>
            </div>
          </Card>
          <Card className="relative overflow-hidden p-4 transition hover:shadow-[var(--shadow-card)]">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-orange-400 to-rose-400" />
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11.5px] font-medium text-[var(--muted-fg)]">{t('dashboard.monthlyExpenses')}</p>
                <p className="mt-1.5 text-[22px] font-bold tracking-[-0.02em] text-[var(--fg)]">
                  <Money amount={metrics.monthlyExpenses} currency={primary} decimals={0} />
                </p>
                <p className="mt-1 text-[11px] text-orange-700 dark:text-orange-400 font-medium">
                  {t('dashboard.ofIncome', { pct: metrics.monthlyIncome > 0 ? `${Math.round((metrics.monthlyExpenses / metrics.monthlyIncome) * 100)}%` : '0%' })}
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-500/12 text-orange-600 dark:text-orange-400">
                <TrendingDown className="h-4.5 w-4.5" />
              </div>
            </div>
          </Card>
          <Card className="relative overflow-hidden p-4 transition hover:shadow-[var(--shadow-card)]">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 to-cyan-400" />
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11.5px] font-medium text-[var(--muted-fg)]">{t('dashboard.emergencySavings')}</p>
                <p className="mt-1.5 text-[22px] font-bold tracking-[-0.02em] text-[var(--fg)]">
                  <Money amount={metrics.emergencySavings} currency={primary} decimals={0} />
                </p>
                <p className="mt-1 text-[11px] text-blue-700 dark:text-blue-400 font-medium">
                  {metrics.emergencyMonths.toFixed(1)} {t('dashboard.monthsCovered')}
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/12 text-blue-600 dark:text-blue-400">
                <ShieldCheck className="h-4.5 w-4.5" />
              </div>
            </div>
          </Card>
          <Card className="relative overflow-hidden p-4 transition hover:shadow-[var(--shadow-card)]">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 to-yellow-500" />
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11.5px] font-medium text-[var(--muted-fg)]">{t('dashboard.availableBalance')}</p>
                <p className="mt-1.5 text-[22px] font-bold tracking-[-0.02em] text-[var(--fg)]">
                  <Money amount={metrics.availableBalance} currency={primary} decimals={0} />
                </p>
                <p className="mt-1 text-[11px] text-[var(--muted-fg)]">
                  {t('finances.monthlyBurn')}: <Money amount={metrics.monthlySubscriptions} currency={primary} decimals={0} />
                </p>
              </div>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Wallet className="h-4.5 w-4.5" />
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Charts Row: Cash Flow + Spending Breakdown */}
      {(isVisible('cash_flow') || isVisible('spending_breakdown')) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {isVisible('cash_flow') && (
            <Card className="lg:col-span-8">
              <CardHeader>
                <div>
                  <CardTitle>{t('dashboard.cashFlow')}</CardTitle>
                  <CardDescription>{t('dashboard.cashFlowSub')}</CardDescription>
                </div>
                <Link to="/finances/reports">
                  <Button variant="ghost" size="xs">
                    {t('app.viewAll')}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cashFlowChartData} barGap={6}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="month" tick={{ fill: 'var(--muted-fg)', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis
                      tick={{ fill: 'var(--muted-fg)', fontSize: 11.5 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => formatMoney(v, primary, locale, { compact: true, decimals: 0 })}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--popover)',
                        borderColor: 'var(--border)',
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                      formatter={(val: number, name: string) => [
                        formatMoney(val, primary, locale, { decimals: 0 }),
                        name === 'income'
                          ? t('finances.income')
                          : name === 'expense'
                            ? t('finances.expense')
                            : t('categories.savings'),
                      ]}
                    />
                    <Bar dataKey="income" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={26} />
                    <Bar dataKey="expense" fill="#E07A5F" radius={[6, 6, 0, 0]} maxBarSize={26} />
                    <Bar dataKey="savings" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={26} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}

          {isVisible('spending_breakdown') && (
            <Card className="lg:col-span-4">
              <CardHeader>
                <div>
                  <CardTitle>{t('dashboard.spendingBreakdown')}</CardTitle>
                  <CardDescription>{formatPeriodLabel(settings.activePeriod, locale, settings.timezone)}</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[175px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={spendingData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={78}
                        paddingAngle={3}
                      >
                        {spendingData.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--popover)',
                          borderColor: 'var(--border)',
                          borderRadius: 12,
                          fontSize: 12,
                        }}
                        formatter={(val: number) => formatMoney(val, primary, locale, { decimals: 0 })}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-2 space-y-1.5">
                  {spendingData.map((entry, idx) => (
                    <div key={entry.category} className="flex items-center justify-between text-[12px]">
                      <span className="flex items-center gap-2 text-[var(--muted-fg)]">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                        />
                        {entry.name}
                      </span>
                      <span className="font-semibold tabular-nums text-[var(--fg)]">
                        <Money amount={entry.value} currency={primary} decimals={0} />
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Intelligence Highlights + Goals Progress */}
      {(isVisible('intelligence_highlights') || isVisible('goals_progress')) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {isVisible('intelligence_highlights') && (
            <Card className="lg:col-span-7">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#C5A476]" />
                  <div>
                    <CardTitle>{t('dashboard.aiRecommendations')}</CardTitle>
                    <CardDescription>{t('intelligence.banner')}</CardDescription>
                  </div>
                </div>
                <Link to="/intelligence">
                  <Button variant="ghost" size="xs">
                    {t('app.viewAll')}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {topInsights.map((ins) => (
                  <Link
                    key={ins.id}
                    to={ins.actionRoute}
                    className="group flex items-start justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--muted)]/30 p-3.5 transition hover:border-[#C5A476]/50 hover:bg-[var(--muted)]/60"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={ins.priority === 'high' ? 'warning' : ins.priority === 'medium' ? 'champagne' : 'sage'}>
                          {ins.type}
                        </Badge>
                      </div>
                      <p className="text-[13.5px] font-semibold text-[var(--fg)]">
                        {locale === 'pt-BR' ? ins.titlePt : ins.titleEn}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[var(--muted-fg)] line-clamp-2">
                        {locale === 'pt-BR' ? ins.summaryPt : ins.summaryEn}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--muted-fg)] transition group-hover:text-[#21483C] dark:group-hover:text-[#91AD9C]" />
                  </Link>
                ))}
              </CardContent>
            </Card>
          )}

          {isVisible('goals_progress') && (
            <Card className="lg:col-span-5">
              <CardHeader>
                <div>
                  <CardTitle>{t('dashboard.goalProgress')}</CardTitle>
                  <CardDescription>{t('dashboard.activeGoals', { count: goals.length })}</CardDescription>
                </div>
                <Link to="/family/goals">
                  <Button variant="ghost" size="xs">
                    {t('app.viewAll')}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="space-y-4">
                {goals.map((g) => {
                  const pct = Math.round((g.currentAmount / g.targetAmount) * 100)
                  return (
                    <div key={g.id}>
                      <div className="mb-1.5 flex items-center justify-between gap-2 text-[12.5px]">
                        <span className="truncate font-semibold text-[var(--fg)]">{g.title}</span>
                        <span className="shrink-0 font-semibold tabular-nums text-[#21483C] dark:text-[#91AD9C]">
                          {pct}%
                        </span>
                      </div>
                      <ProgressBar value={g.currentAmount} max={g.targetAmount} color={g.color} />
                      <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--muted-fg)]">
                        <span>
                          <Money amount={g.currentAmount} currency={g.currency} decimals={0} /> /{' '}
                          <Money amount={g.targetAmount} currency={g.currency} decimals={0} />
                        </span>
                        <span>{formatDate(g.targetDate, locale, settings.timezone, 'monthYear')}</span>
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Upcoming Bills, Events & Document Expiration Alerts */}
      {(isVisible('upcoming_bills_events') || isVisible('document_alerts')) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {isVisible('upcoming_bills_events') && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>{t('dashboard.upcomingBills')}</CardTitle>
                  <Link to="/finances/bills" className="text-[12px] font-medium text-[#21483C] dark:text-[#91AD9C] hover:underline">
                    {t('app.viewAll')}
                  </Link>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {upcomingBills.length === 0 ? (
                    <p className="text-[12.5px] text-[var(--muted-fg)]">{t('app.noResults')}</p>
                  ) : (
                    upcomingBills.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] px-3 py-2.5">
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium">{tx.description}</p>
                          <p className="text-[11px] text-[var(--muted-fg)]">
                            {formatDate(tx.date, locale, settings.timezone, 'dayMonth')} · {t(`status.${tx.status}`)}
                          </p>
                        </div>
                        <span className="shrink-0 text-[13px] font-semibold tabular-nums">
                          <Money amount={tx.amount} currency={tx.currency} />
                        </span>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>{t('dashboard.upcomingEvents')}</CardTitle>
                  <Link to="/family/calendar" className="text-[12px] font-medium text-[#21483C] dark:text-[#91AD9C] hover:underline">
                    {t('app.viewAll')}
                  </Link>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {upcomingEvents.map((ev) => (
                    <div key={ev.id} className="flex items-center gap-3 rounded-xl border border-[var(--border)] px-3 py-2.5">
                      <div className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-xl bg-[#21483C]/8 text-[#21483C] dark:bg-[#91AD9C]/15 dark:text-[#CBE0D2]">
                        <Calendar className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium">{ev.title}</p>
                        <p className="text-[11px] text-[var(--muted-fg)]">
                          {formatDate(ev.date, locale, settings.timezone, 'medium')}
                          {ev.time ? ` · ${ev.time}` : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </>
          )}

          {isVisible('document_alerts') && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-1.5">
                  <FileClock className="h-4 w-4 text-[#C5A476]" />
                  <CardTitle>{t('dashboard.docAlerts')}</CardTitle>
                </div>
                <Link to="/documents/expirations" className="text-[12px] font-medium text-[#21483C] dark:text-[#91AD9C] hover:underline">
                  {t('app.viewAll')}
                </Link>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {metrics.expiringDocs.slice(0, 4).map((doc) => {
                  const days = doc.expirationDate ? daysUntil(doc.expirationDate) : 999
                  const urgent = days <= 60
                  return (
                    <Link
                      key={doc.id}
                      to="/documents/vault"
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] px-3 py-2.5 transition hover:bg-[var(--muted)]/50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium">{doc.title}</p>
                        <p className="text-[11px] text-[var(--muted-fg)]">
                          {doc.expirationDate ? formatDate(doc.expirationDate, locale, settings.timezone, 'short') : ''}
                        </p>
                      </div>
                      <Badge variant={urgent ? 'warning' : 'sage'}>
                        {days} {t('documents.days')}
                      </Badge>
                    </Link>
                  )
                })}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Recent Transactions + Family Activity Feed */}
      {(isVisible('recent_transactions') || isVisible('family_activity')) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {isVisible('recent_transactions') && (
            <Card className="lg:col-span-8">
              <CardHeader>
                <CardTitle>{t('dashboard.recentTransactions')}</CardTitle>
                <Link to="/finances/transactions">
                  <Button variant="ghost" size="xs">
                    {t('app.viewAll')}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                <div className="divide-y divide-[var(--border)]">
                  {recentTxs.map((tx) => {
                    const member = getMember(tx.memberId)
                    return (
                      <div key={tx.id} className="flex items-center justify-between gap-3 py-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          {member && <MemberAvatar initials={member.initials} color={member.avatarColor} size="sm" />}
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-[var(--fg)]">{tx.description}</p>
                            <p className="text-[11px] text-[var(--muted-fg)]">
                              {t(`categories.${tx.category}`)} · {formatDate(tx.date, locale, settings.timezone, 'dayMonth')}
                              {tx.currency !== primary ? ` · ${tx.currency}` : ''}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 text-[13.5px] font-semibold tabular-nums ${
                            tx.type === 'income'
                              ? 'text-[#2C6E58] dark:text-[#7CD0B0]'
                              : tx.type === 'transfer'
                                ? 'text-[var(--muted-fg)]'
                                : 'text-[var(--fg)]'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : tx.type === 'expense' ? '−' : ''}
                          <Money amount={tx.amount} currency={tx.currency} />
                        </span>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {isVisible('family_activity') && (
            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>{t('dashboard.activityFeed')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {activity.slice(0, 6).map((act) => {
                  const member = getMember(act.actorId)
                  return (
                    <div key={act.id} className="flex items-start gap-2.5">
                      {member && <MemberAvatar initials={member.initials} color={member.avatarColor} size="xs" className="mt-0.5" />}
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] leading-snug text-[var(--fg)]">
                          <span className="font-semibold">{member?.nickname || t('lifeGraph.centerLabel')}</span>{' '}
                          <span className="text-[var(--muted-fg)]">· {act.targetLabel}</span>
                        </p>
                        <p className="text-[10.5px] text-[var(--muted-fg)]">
                          {formatRelativeTime(act.timestamp, locale)}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Customize widgets modal */}
      <Modal
        open={customizeOpen}
        onClose={() => setCustomizeOpen(false)}
        title={t('dashboard.customizeWidgets')}
        subtitle={t('dashboard.customizeWidgetsSub')}
        guardUnsaved={false}
      >
        <div className="flex min-h-full flex-col">
        <div className="space-y-2">
          {orderedWidgets.map((w, idx) => (
            <div
              key={w.id}
              className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3 py-2.5"
            >
              <label className="flex items-center gap-2.5 text-[13px] font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={w.visible}
                  onChange={() => toggleWidgetVisibility(w.id)}
                  className="h-4 w-4 accent-[#21483C]"
                />
                {t(`dashboard.widgetLabels.${w.id}`)}
              </label>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => moveWidget(w.id, 'up')}
                  disabled={idx === 0}
                  className="rounded-lg p-1 text-[var(--muted-fg)] hover:bg-[var(--muted)] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => moveWidget(w.id, 'down')}
                  disabled={idx === orderedWidgets.length - 1}
                  className="rounded-lg p-1 text-[var(--muted-fg)] hover:bg-[var(--muted)] disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
        <ModalActions className="justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => {
              const ok = await confirm({ message: t('app.confirmResetWidgets'), tone: 'danger' })
              if (!ok) return
              resetWidgets()
            }}
          >
            {t('dashboard.restoreDefault')}
          </Button>
          <Button size="sm" onClick={() => setCustomizeOpen(false)}>
            {t('app.close')}
          </Button>
        </ModalActions>
        </div>
      </Modal>
    </div>
  )
}
