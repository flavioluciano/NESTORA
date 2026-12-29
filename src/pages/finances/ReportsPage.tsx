import React, { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, PageHeader } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useFamilyMetrics } from '@/hooks/useFamilyMetrics'
import { CASH_FLOW_HISTORY } from '@/data/mockData'
import { convertCurrency, formatMoney } from '@/lib/currency'
import { formatPeriodLabel } from '@/lib/format'

export function ReportsPage() {
  const { t } = useTranslation()
  const { settings, budgets } = useNestoraStore()
  const metrics = useFamilyMetrics()
  const primary = settings.primaryCurrency
  const locale = settings.language

  const trendData = useMemo(
    () =>
      CASH_FLOW_HISTORY.map((m) => ({
        month: formatPeriodLabel(m.month, locale, settings.timezone).slice(0, 3),
        income: Math.round(convertCurrency(m.income, 'EUR', primary)),
        expense: Math.round(convertCurrency(m.expense, 'EUR', primary)),
        netWorth: Math.round(convertCurrency(m.netWorth, 'EUR', primary)),
      })),
    [locale, primary, settings.timezone]
  )

  const budgetVsActual = useMemo(
    () =>
      budgets
        .filter((b) => b.category !== 'savings')
        .map((b) => ({
          name: t(`categories.${b.category}`),
          budget: Math.round(convertCurrency(b.limit, b.currency, primary)),
          actual: Math.round(metrics.spendingByCategory[b.category] || 0),
        })),
    [budgets, metrics.spendingByCategory, primary, t]
  )

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.finances')}
        title={t('finances.reportsTitle')}
        description="Tendências consolidadas, evolução patrimonial e comparativo orçado vs. realizado."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Evolução do patrimônio líquido</CardTitle>
              <CardDescription>Últimos 6 meses ({primary})</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="nwGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#21483C" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#21483C" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" tick={{ fill: 'var(--muted-fg)', fontSize: 12 }} axisLine={false} tickLine={false} />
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
                <Area type="monotone" dataKey="netWorth" stroke="#21483C" strokeWidth={2.4} fill="url(#nwGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>{t('finances.budgetVsActual')}</CardTitle>
              <CardDescription>{formatPeriodLabel(settings.activePeriod, locale, settings.timezone)}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={budgetVsActual}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fill: 'var(--muted-fg)', fontSize: 10.5 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: 'var(--muted-fg)', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatMoney(v, primary, locale, { compact: true, decimals: 0 })}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--popover)', borderColor: 'var(--border)', borderRadius: 12, fontSize: 12 }}
                  formatter={(v: number) => formatMoney(v, primary, locale, { decimals: 0 })}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="budget" name="Orçado" fill="#91AD9C" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actual" name="Realizado" fill="#21483C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
