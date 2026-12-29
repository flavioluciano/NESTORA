import React from 'react'
import { useTranslation } from 'react-i18next'
import { Badge, Card, Money, PageHeader, ProgressBar } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { convertCurrency } from '@/lib/currency'
import { formatDate } from '@/lib/format'

export function DebtsPage() {
  const { t } = useTranslation()
  const { debts, settings } = useNestoraStore()
  const primary = settings.primaryCurrency

  const totalDebt = debts.reduce((s, d) => s + convertCurrency(d.remainingBalance, d.currency, primary), 0)
  const monthlyService = debts.reduce((s, d) => s + convertCurrency(d.monthlyPayment, d.currency, primary), 0)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.finances')}
        title={t('finances.debtsTitle')}
        description="Acompanhe financiamentos imobiliários, empréstimos e parcelamentos ativos em EUR e BRL."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <p className="text-[11.5px] text-[var(--muted-fg)]">Saldo devedor consolidado ({primary})</p>
          <p className="mt-1 text-[28px] font-semibold"><Money amount={totalDebt} currency={primary} decimals={0} /></p>
        </Card>
        <Card className="p-5">
          <p className="text-[11.5px] text-[var(--muted-fg)]">Comprometimento mensal ({primary})</p>
          <p className="mt-1 text-[28px] font-semibold"><Money amount={monthlyService} currency={primary} decimals={0} /></p>
        </Card>
      </div>

      <div className="space-y-4">
        {debts.map((debt) => {
          const paidOff = debt.originalAmount - debt.remainingBalance
          const pct = Math.round((paidOff / debt.originalAmount) * 100)
          return (
            <Card key={debt.id} className="p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-[16px] font-semibold">{debt.name}</h3>
                    <Badge variant="outline">{debt.currency}</Badge>
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-[var(--muted-fg)]">
                    {debt.lender} · Taxa {debt.interestRate}% a.a. · Quitação prevista: {formatDate(debt.endDate, settings.language, settings.timezone, 'monthYear')}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-[22px] font-semibold tabular-nums">
                    <Money amount={debt.remainingBalance} currency={debt.currency} decimals={0} />
                  </p>
                  <p className="text-[11.5px] text-[var(--muted-fg)]">
                    Parcela: <Money amount={debt.monthlyPayment} currency={debt.currency} />
                  </p>
                </div>
              </div>
              <div className="mt-4">
                <div className="mb-1.5 flex justify-between text-[12px]">
                  <span className="text-[var(--muted-fg)]">{pct}% amortizado</span>
                  <span className="text-[var(--muted-fg)]">
                    Original: <Money amount={debt.originalAmount} currency={debt.currency} decimals={0} />
                  </span>
                </div>
                <ProgressBar value={paidOff} max={debt.originalAmount} color="#21483C" />
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
