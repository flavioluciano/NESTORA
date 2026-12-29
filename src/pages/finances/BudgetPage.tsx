import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CalendarRange, CheckCircle2, RefreshCw } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Modal,
  ModalActions,
  ModalCancelButton,
  Money,
  PageHeader,
  ProgressBar,
} from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useFamilyMetrics } from '@/hooks/useFamilyMetrics'
import { convertCurrency } from '@/lib/currency'
import { formatPeriodLabel } from '@/lib/format'
import { monthBounds, monthlyPeriodId } from '@/lib/cashClosing'

export function BudgetPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { settings, budgets, cashClosings, members, updateBudgetLimit, toggleBudgetRollover, closeCashPeriod } =
    useNestoraStore()
  const metrics = useFamilyMetrics()
  const primary = settings.primaryCurrency
  const [closingOpen, setClosingOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draftLimit, setDraftLimit] = useState('')

  const rows = useMemo(() => {
    return budgets.map((b) => {
      const limitConv = convertCurrency(b.limit, b.currency, primary)
      const spent =
        b.category === 'savings'
          ? metrics.monthlyTransfers
          : metrics.spendingByCategory[b.category] || 0
      const pct = limitConv > 0 ? Math.round((spent / limitConv) * 100) : 0
      const projected = Math.round(spent * (31 / 28))
      return { ...b, limitConv, spent, remaining: limitConv - spent, pct, projected }
    })
  }, [budgets, metrics, primary])

  const totalLimit = rows.reduce((s, r) => s + r.limitConv, 0)
  const totalSpent = rows.reduce((s, r) => s + r.spent, 0)
  const monthClosed = (cashClosings ?? []).some((c) => c.id === monthlyPeriodId(settings.activePeriod))

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.finances')}
        title={t('finances.budgetTitle')}
        description={formatPeriodLabel(settings.activePeriod, settings.language, settings.timezone)}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/finances/closings')}>
              <CalendarRange className="h-4 w-4" />
              {t('finances.weeklyClosing')}
            </Button>
            <Button onClick={() => setClosingOpen(true)}>
              <CheckCircle2 className="h-4 w-4" />
              {monthClosed ? t('finances.closingClosed') : t('finances.monthlyClosing')}
            </Button>
          </>
        }
      />

      {/* Global budget overview */}
      <Card className="bg-nestora-hero border-0 text-[#F7F5EF] p-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#C5A476]">Orçamento total</p>
            <p className="mt-1 text-[30px] font-semibold tabular-nums">
              <Money amount={totalLimit} currency={primary} decimals={0} />
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#F7F5EF]/70">{t('finances.spent')}</p>
            <p className="mt-1 text-[30px] font-semibold tabular-nums">
              <Money amount={totalSpent} currency={primary} decimals={0} />
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.12em] text-[#F7F5EF]/70">{t('finances.remaining')}</p>
            <p className="mt-1 text-[30px] font-semibold tabular-nums text-[#CBE0D2]">
              <Money amount={totalLimit - totalSpent} currency={primary} decimals={0} />
            </p>
          </div>
        </div>
        <div className="mt-4">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-[#C5A476] transition-all duration-500"
              style={{ width: `${Math.min(100, Math.round((totalSpent / Math.max(1, totalLimit)) * 100))}%` }}
            />
          </div>
        </div>
      </Card>

      {/* Category cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((r) => {
          const over = r.spent > r.limitConv
          const warn = !over && r.pct >= r.alertThreshold
          return (
            <Card key={r.id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-semibold">{t(`categories.${r.category}`)}</h3>
                  <div className="mt-1 flex items-center gap-2">
                    {over && <Badge variant="danger">{t('finances.overBudget')}</Badge>}
                    {warn && <Badge variant="warning">{r.pct}%</Badge>}
                    {!over && !warn && <Badge variant="sage">{r.pct}%</Badge>}
                    <button
                      onClick={() => toggleBudgetRollover(r.id)}
                      className={`inline-flex items-center gap-1 text-[11px] cursor-pointer ${
                        r.rollover ? 'text-[#21483C] dark:text-[#91AD9C] font-medium' : 'text-[var(--muted-fg)]'
                      }`}
                    >
                      <RefreshCw className="h-3 w-3" />
                      {t('finances.rollover')}
                    </button>
                  </div>
                </div>
                {editingId === r.id ? (
                  <div className="flex items-center gap-1">
                    <Input
                      type="number"
                      className="h-8 w-24 text-right"
                      value={draftLimit}
                      onChange={(e) => setDraftLimit(e.target.value)}
                    />
                    <Button
                      size="xs"
                      onClick={() => {
                        const val = Number(draftLimit)
                        if (val > 0) updateBudgetLimit(r.id, val)
                        setEditingId(null)
                        toast.success(t('app.save'))
                      }}
                    >
                      OK
                    </Button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setEditingId(r.id)
                      setDraftLimit(String(r.limit))
                    }}
                    className="text-[12px] font-medium text-[var(--muted-fg)] hover:text-[var(--fg)] cursor-pointer tabular-nums"
                  >
                    <Money amount={r.limit} currency={r.currency} decimals={0} /> ✎
                  </button>
                )}
              </div>

              <div className="mt-4">
                <ProgressBar
                  value={r.spent}
                  max={r.limitConv}
                  color={over ? '#B4433B' : warn ? '#B57F35' : r.category === 'savings' ? '#2C6E58' : '#21483C'}
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-[12px]">
                <span className="text-[var(--muted-fg)]">
                  {t('finances.spent')}: <strong className="text-[var(--fg)]"><Money amount={r.spent} currency={primary} decimals={0} /></strong>
                </span>
                <span className={over ? 'text-[#B4433B] font-semibold' : 'text-[var(--muted-fg)]'}>
                  {t('finances.remaining')}: <Money amount={r.remaining} currency={primary} decimals={0} />
                </span>
              </div>
              <p className="mt-1.5 text-[11px] text-[var(--muted-fg)]">
                {t('finances.projectedEnd')}: <Money amount={r.projected} currency={primary} decimals={0} />
              </p>
            </Card>
          )
        })}
      </div>

      {/* Interactive Monthly Closing Modal */}
      <Modal
        open={closingOpen}
        onClose={() => setClosingOpen(false)}
        title={t('finances.monthlyClosing')}
        subtitle={formatPeriodLabel(settings.activePeriod, settings.language, settings.timezone)}
        guardUnsaved={false}
      >
        <div className="space-y-3 text-[13px]">
          <div className="rounded-xl bg-[var(--muted)]/50 p-4 space-y-2">
            <div className="flex justify-between">
              <span className="text-[var(--muted-fg)]">{t('dashboard.monthlyIncome')}</span>
              <strong className="text-[#2C6E58] dark:text-[#7CD0B0]"><Money amount={metrics.monthlyIncome} currency={primary} /></strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted-fg)]">{t('dashboard.monthlyExpenses')}</span>
              <strong><Money amount={metrics.monthlyExpenses} currency={primary} /></strong>
            </div>
            <div className="flex justify-between border-t border-[var(--border)] pt-2">
              <span className="font-semibold">Resultado líquido do mês</span>
              <strong className="text-[#21483C] dark:text-[#91AD9C]"><Money amount={metrics.monthlySurplus} currency={primary} signed /></strong>
            </div>
          </div>
          <p className="text-[12px] text-[var(--muted-fg)]">
            Ao concluir o fechamento (demonstrativo), as categorias com <strong>rollover</strong> ativo transferem seu saldo para o próximo mês.
          </p>
          <ModalActions>
            <ModalCancelButton />
            <Button
              onClick={() => {
                const bounds = monthBounds(settings.activePeriod)
                const owner = members.find((m) => m.role === 'owner') || members[0]
                closeCashPeriod({
                  id: monthlyPeriodId(settings.activePeriod),
                  kind: 'monthly',
                  periodStart: bounds.start,
                  periodEnd: bounds.end,
                  closedBy: owner?.id || 'mem_rafael',
                })
                setClosingOpen(false)
                toast.success(t('finances.closingDone'))
              }}
              disabled={monthClosed}
            >
              {monthClosed ? t('finances.closingClosed') : t('app.confirm')}
            </Button>
          </ModalActions>
        </div>
      </Modal>
    </div>
  )
}
