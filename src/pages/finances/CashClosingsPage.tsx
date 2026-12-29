import React, { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CalendarRange, CheckCircle2, ClipboardCheck, Landmark, RotateCcw } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Modal,
  ModalActions,
  ModalCancelButton,
  Money,
  PageHeader,
} from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { convertCurrency, formatMoney } from '@/lib/currency'
import { CASH_FLOW_HISTORY } from '@/data/mockData'
import { formatDate, formatPeriodLabel } from '@/lib/format'
import {
  APP_TODAY,
  monthlyCashPeriod,
  monthlyPeriodsFor,
  periodStatus,
  startOfWeekMonday,
  summarizeCashPeriod,
  weeklyPeriodId,
  weeksOverlappingMonth,
  type CashClosingKind,
  type CashPeriod,
} from '@/lib/cashClosing'

function statusBadge(status: ReturnType<typeof periodStatus>, t: (key: string) => string) {
  if (status === 'closed') return <Badge variant="success">{t('finances.closingClosed')}</Badge>
  if (status === 'in_progress') return <Badge variant="champagne">{t('finances.closingInProgress')}</Badge>
  if (status === 'ready') return <Badge variant="warning">{t('finances.closingReady')}</Badge>
  return <Badge variant="outline">{t('finances.closingUpcoming')}</Badge>
}

export function CashClosingsPage() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const view = (searchParams.get('view') === 'monthly' ? 'monthly' : 'weekly') as CashClosingKind
  const { settings, transactions, accounts, cashClosings, members, closeCashPeriod, reopenCashPeriod } =
    useNestoraStore()
  const primary = settings.primaryCurrency
  const locale = settings.language
  const confirm = useConfirm()
  const [selected, setSelected] = useState<CashPeriod | null>(null)

  const closedIds = useMemo(() => new Set((cashClosings ?? []).map((c) => c.id)), [cashClosings])
  const periods = useMemo(
    () => (view === 'weekly' ? weeksOverlappingMonth(settings.activePeriod) : monthlyPeriodsFor(settings.activePeriod)),
    [settings.activePeriod, view]
  )

  const rows = useMemo(
    () =>
      periods.map((period) => {
        const summary = summarizeCashPeriod(period, transactions, accounts, primary)
        if (period.kind === 'monthly' && summary.transactionCount === 0) {
          const history = CASH_FLOW_HISTORY.find((m) => m.month === period.start.slice(0, 7))
          if (history) {
            summary.income = convertCurrency(history.income, 'EUR', primary)
            summary.expenses = convertCurrency(history.expense, 'EUR', primary)
            summary.net = summary.income - summary.expenses
            summary.transfers = convertCurrency(history.savings, 'EUR', primary)
            summary.paidExpenses = summary.expenses
          }
        }
        return {
          period,
          summary,
          status: periodStatus(period, closedIds),
          closing: (cashClosings ?? []).find((c) => c.id === period.id),
        }
      }),
    [periods, transactions, accounts, primary, closedIds, cashClosings]
  )

  const currentPeriod = useMemo(() => {
    if (view === 'weekly') {
      const start = startOfWeekMonday(APP_TODAY)
      return periods.find((p) => p.id === weeklyPeriodId(start)) || periods[periods.length - 1]
    }
    return monthlyCashPeriod(settings.activePeriod)
  }, [periods, settings.activePeriod, view])

  const currentRow = rows.find((r) => r.period.id === currentPeriod?.id) || rows[rows.length - 1]

  const chartData = useMemo(
    () =>
      rows.map((row) => ({
        name:
          row.period.kind === 'weekly'
            ? `${t('finances.weekShort')} ${row.period.weekNumber}`
            : formatPeriodLabel(row.period.start.slice(0, 7), locale, settings.timezone).slice(0, 3),
        income: Math.round(row.summary.income),
        expense: Math.round(row.summary.expenses),
        net: Math.round(row.summary.net),
      })),
    [rows, t, locale, settings.timezone]
  )

  const periodLabel = (period: CashPeriod) => {
    if (period.kind === 'monthly') {
      return formatPeriodLabel(period.start.slice(0, 7), locale, settings.timezone)
    }
    return `${t('finances.weekLabel')} ${period.weekNumber} · ${formatDate(period.start, locale, settings.timezone, 'dayMonth')} – ${formatDate(period.end, locale, settings.timezone, 'dayMonth')}`
  }

  const selectedRow = selected ? rows.find((r) => r.period.id === selected.id) : null

  const setView = (next: CashClosingKind) => {
    setSearchParams(next === 'weekly' ? {} : { view: next })
  }

  const handleClose = (period: CashPeriod) => {
    const owner = members.find((m) => m.role === 'owner') || members[0]
    closeCashPeriod({
      id: period.id,
      kind: period.kind,
      periodStart: period.start,
      periodEnd: period.end,
      closedBy: owner?.id || 'mem_rafael',
    })
    toast.success(period.kind === 'weekly' ? t('finances.weeklyClosingDone') : t('finances.closingDone'))
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.finances')}
        title={t('finances.closingsTitle')}
        description={t('finances.closingsSub')}
        actions={
          currentRow && currentRow.status !== 'closed' && currentRow.status !== 'upcoming' ? (
            <Button onClick={() => setSelected(currentRow.period)}>
              <CheckCircle2 className="h-4 w-4" />
              {view === 'weekly' ? t('finances.closeCurrentWeek') : t('finances.closeCurrentMonth')}
            </Button>
          ) : undefined
        }
      />

      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Landmark className="mt-0.5 h-4 w-4 text-[#21483C] dark:text-[#91AD9C]" />
          <p className="text-[13px] text-[var(--muted-fg)]">{t('finances.closeAssistBanner')}</p>
        </div>
        <Link to="/finances/banks">
          <Button size="sm" variant="outline">{t('finances.openBankAssist')}</Button>
        </Link>
      </Card>

      <div className="flex flex-wrap gap-2">
        {([
          ['weekly', t('finances.weeklyClosing')],
          ['monthly', t('finances.monthlyClosing')],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setView(id)}
            className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium cursor-pointer transition ${
              view === id
                ? 'bg-[#21483C] text-[#F7F5EF] dark:bg-[#91AD9C] dark:text-[#111614]'
                : 'bg-[var(--muted)] text-[var(--muted-fg)] hover:text-[var(--fg)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {currentRow && (
        <Card className="bg-nestora-hero border-0 text-[#F7F5EF] p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-[#C5A476]">
                {view === 'weekly' ? t('finances.currentWeek') : t('finances.currentMonth')}
              </p>
              <h2 className="mt-1 text-[22px] font-semibold tracking-[-0.02em]">{periodLabel(currentRow.period)}</h2>
            </div>
            {statusBadge(currentRow.status, t)}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div>
              <p className="text-[11px] text-[#F7F5EF]/70">{t('finances.openingCash')}</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums">
                <Money amount={currentRow.summary.openingCash} currency={primary} decimals={0} />
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#F7F5EF]/70">{t('finances.income')}</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums text-[#CBE0D2]">
                <Money amount={currentRow.summary.income} currency={primary} decimals={0} />
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#F7F5EF]/70">{t('finances.expense')}</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums">
                <Money amount={currentRow.summary.expenses} currency={primary} decimals={0} />
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#F7F5EF]/70">{t('finances.closingCash')}</p>
              <p className="mt-1 text-[22px] font-semibold tabular-nums">
                <Money amount={currentRow.summary.closingCash} currency={primary} decimals={0} />
              </p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4 text-[12.5px] text-[#F7F5EF]/80">
            <span>
              {t('finances.netResult')}:{' '}
              <strong className="text-[#F7F5EF]">
                <Money amount={currentRow.summary.net} currency={primary} signed decimals={0} />
              </strong>
            </span>
            <span>
              {t('finances.transfer')}: <Money amount={currentRow.summary.transfers} currency={primary} decimals={0} />
            </span>
            <span>
              {currentRow.summary.transactionCount} {t('finances.closingEntries')}
            </span>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{view === 'weekly' ? t('finances.weeklyCashFlow') : t('finances.monthlyCashFlow')}</CardTitle>
            <CardDescription>
              {formatPeriodLabel(settings.activePeriod, locale, settings.timezone)} · {primary}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fill: 'var(--muted-fg)', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fill: 'var(--muted-fg)', fontSize: 11.5 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => formatMoney(v, primary, locale, { compact: true, decimals: 0 })}
              />
              <Tooltip
                contentStyle={{ backgroundColor: 'var(--popover)', borderColor: 'var(--border)', borderRadius: 12, fontSize: 12 }}
                formatter={(v: number) => formatMoney(v, primary, locale, { decimals: 0 })}
              />
              <Bar dataKey="income" name={t('finances.income')} fill="#91AD9C" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" name={t('finances.expense')} fill="#21483C" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4">
        {rows.map((row) => (
          <Card key={row.period.id} className="p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[15px] font-semibold">{periodLabel(row.period)}</h3>
                  {statusBadge(row.status, t)}
                </div>
                <p className="mt-1 text-[12.5px] text-[var(--muted-fg)]">
                  {row.summary.transactionCount > 0
                    ? `${row.summary.transactionCount} ${t('finances.closingEntries')}`
                    : t('finances.historicalTotals')}
                  {row.closing
                    ? ` · ${t('finances.closedOn')} ${formatDate(row.closing.closedAt, locale, settings.timezone, 'medium')}`
                    : ''}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[520px]">
                <div>
                  <p className="text-[11px] text-[var(--muted-fg)]">{t('finances.income')}</p>
                  <p className="text-[14px] font-semibold text-[#2C6E58] dark:text-[#7CD0B0]">
                    <Money amount={row.summary.income} currency={primary} decimals={0} />
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--muted-fg)]">{t('finances.expense')}</p>
                  <p className="text-[14px] font-semibold">
                    <Money amount={row.summary.expenses} currency={primary} decimals={0} />
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--muted-fg)]">{t('finances.netResult')}</p>
                  <p className="text-[14px] font-semibold">
                    <Money amount={row.summary.net} currency={primary} signed decimals={0} />
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--muted-fg)]">{t('finances.closingCash')}</p>
                  <p className="text-[14px] font-semibold">
                    <Money amount={row.summary.closingCash} currency={primary} decimals={0} />
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="outline" size="sm" onClick={() => setSelected(row.period)}>
                  {t('finances.viewClosing')}
                </Button>
                {row.status !== 'closed' && row.status !== 'upcoming' && (
                  <Button size="sm" onClick={() => setSelected(row.period)}>
                    <ClipboardCheck className="h-3.5 w-3.5" />
                    {t('finances.closePeriod')}
                  </Button>
                )}
                {row.status === 'closed' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      const ok = await confirm({ message: t('app.confirmReopenPeriod') })
                      if (!ok) return
                      reopenCashPeriod(row.period.id)
                      toast.success(t('finances.closingReopened'))
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {t('finances.reopenClosing')}
                  </Button>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={!!selectedRow}
        onClose={() => setSelected(null)}
        title={selectedRow ? periodLabel(selectedRow.period) : t('finances.closingsTitle')}
        subtitle={selectedRow?.period.kind === 'weekly' ? t('finances.weeklyClosing') : t('finances.monthlyClosing')}
        maxWidth="max-w-2xl"
        guardUnsaved={false}
      >
        {selectedRow && (
          <div className="space-y-4 text-[13px]">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                [t('finances.openingCash'), selectedRow.summary.openingCash, false],
                [t('finances.income'), selectedRow.summary.income, false],
                [t('finances.expense'), selectedRow.summary.expenses, false],
                [t('finances.closingCash'), selectedRow.summary.closingCash, false],
              ].map(([label, amount]) => (
                <div key={String(label)} className="rounded-xl bg-[var(--muted)]/50 p-3">
                  <p className="text-[11px] text-[var(--muted-fg)]">{label}</p>
                  <p className="mt-1 font-semibold">
                    <Money amount={Number(amount)} currency={primary} />
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-[var(--muted)]/50 p-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-[var(--muted-fg)]">{t('finances.paidExpenses')}</span>
                <strong><Money amount={selectedRow.summary.paidExpenses} currency={primary} /></strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted-fg)]">{t('finances.pendingExpenses')}</span>
                <strong><Money amount={selectedRow.summary.pendingExpenses} currency={primary} /></strong>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted-fg)]">{t('finances.transfer')}</span>
                <strong><Money amount={selectedRow.summary.transfers} currency={primary} /></strong>
              </div>
              <div className="flex justify-between border-t border-[var(--border)] pt-2">
                <span className="font-semibold">{t('finances.netResult')}</span>
                <strong className="text-[#21483C] dark:text-[#91AD9C]">
                  <Money amount={selectedRow.summary.net} currency={primary} signed />
                </strong>
              </div>
            </div>

            {selectedRow.summary.unreconciledCount > 0 && (
              <p className="rounded-xl border border-[#B57F35]/30 bg-[#B57F35]/10 px-3 py-2 text-[12px] text-[#8D6020] dark:text-[#E3BA78]">
                {selectedRow.summary.unreconciledCount} {t('finances.unreconciledInPeriod')}
              </p>
            )}

            {Object.keys(selectedRow.summary.spendingByCategory).length > 0 && (
              <div>
                <p className="mb-2 text-[12px] font-medium text-[var(--muted-fg)]">{t('dashboard.spendingBreakdown')}</p>
                <div className="space-y-1.5">
                  {Object.entries(selectedRow.summary.spendingByCategory)
                    .sort((a, b) => b[1] - a[1])
                    .map(([category, amount]) => (
                      <div key={category} className="flex justify-between">
                        <span>{t(`categories.${category}`)}</span>
                        <Money amount={amount} currency={primary} />
                      </div>
                    ))}
                </div>
              </div>
            )}

            <div>
              <p className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted-fg)]">
                <CalendarRange className="h-3.5 w-3.5" />
                {t('finances.periodEntries')}
              </p>
              {selectedRow.summary.transactions.length === 0 ? (
                <p className="text-[12.5px] text-[var(--muted-fg)]">{t('finances.noEntriesInPeriod')}</p>
              ) : (
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {selectedRow.summary.transactions.map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{tx.description}</p>
                        <p className="text-[11px] text-[var(--muted-fg)]">
                          {formatDate(tx.date, locale, settings.timezone, 'short')} · {t(`categories.${tx.category}`)}
                        </p>
                      </div>
                      <span className={tx.type === 'income' ? 'text-[#2C6E58] dark:text-[#7CD0B0] font-semibold' : 'font-semibold'}>
                        <Money
                          amount={
                            tx.type === 'income'
                              ? convertCurrency(tx.amount, tx.currency, primary)
                              : tx.type === 'expense'
                                ? -convertCurrency(tx.amount, tx.currency, primary)
                                : convertCurrency(tx.amount, tx.currency, primary)
                          }
                          currency={primary}
                          signed={tx.type !== 'transfer'}
                        />
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <p className="text-[12px] text-[var(--muted-fg)]">{t('finances.closingHint')}</p>

            <ModalActions>
              <ModalCancelButton />
              {selectedRow.status !== 'closed' && selectedRow.status !== 'upcoming' && (
                <Button
                  onClick={async () => {
                    const ok = await confirm({ message: t('app.confirmClosePeriod') })
                    if (!ok) return
                    handleClose(selectedRow.period)
                    setSelected(null)
                  }}
                >
                  {t('app.confirm')}
                </Button>
              )}
            </ModalActions>
          </div>
        )}
      </Modal>
    </div>
  )
}
