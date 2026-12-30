import React, { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  DemoBanner,
  Money,
  PageHeader,
} from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useFamilyMetrics } from '@/hooks/useFamilyMetrics'
import { convertCurrency, formatMoney } from '@/lib/currency'
import { TWIN_PRESETS } from '@/lib/twinPresets'

export function FamilyTwinPage() {
  const { t } = useTranslation()
  const { settings, twinScenarios } = useNestoraStore()
  const metrics = useFamilyMetrics()
  const locale = settings.language
  const primary = settings.primaryCurrency
  const scenarios = twinScenarios.length > 0 ? twinScenarios : TWIN_PRESETS
  const fallback = scenarios[0] || TWIN_PRESETS[0]

  const [selectedPresetId, setSelectedPresetId] = useState(fallback.id)
  const preset = scenarios.find((s) => s.id === selectedPresetId) || fallback

  const conv = (v: number) => Math.round(convertCurrency(v, preset.currency, primary))

  const [oneTimeCost, setOneTimeCost] = useState(conv(preset.oneTimeCost))
  const [incomeDelta, setIncomeDelta] = useState(conv(preset.monthlyIncomeDelta))
  const [expenseDelta, setExpenseDelta] = useState(conv(preset.monthlyExpenseDelta))
  const [debtDelta, setDebtDelta] = useState(conv(preset.debtDelta))
  const [horizon, setHorizon] = useState<12 | 24 | 60>(preset.horizonMonths)

  const applyPreset = (id: string) => {
    setSelectedPresetId(id)
    const p = scenarios.find((s) => s.id === id)
    if (!p) return
    setOneTimeCost(Math.round(convertCurrency(p.oneTimeCost, p.currency, primary)))
    setIncomeDelta(Math.round(convertCurrency(p.monthlyIncomeDelta, p.currency, primary)))
    setExpenseDelta(Math.round(convertCurrency(p.monthlyExpenseDelta, p.currency, primary)))
    setDebtDelta(Math.round(convertCurrency(p.debtDelta, p.currency, primary)))
    setHorizon(p.horizonMonths)
  }

  const simulation = useMemo(() => {
    const baseNetWorth = metrics.netWorth
    const baseMonthlySurplus = metrics.monthlySurplus
    const newMonthlySurplus = baseMonthlySurplus + incomeDelta - expenseDelta
    const monthlyCashFlowImpact = incomeDelta - expenseDelta
    const newEmergency = Math.max(0, metrics.emergencySavings - Math.min(oneTimeCost, metrics.emergencySavings))
    const newEmergencyMonths =
      metrics.monthlyExpenses + expenseDelta > 0
        ? newEmergency / Math.max(1, metrics.monthlyExpenses + expenseDelta)
        : 0
    const newLiabilities = Math.max(0, metrics.totalLiabilities + debtDelta)

    const points = []
    let currBase = baseNetWorth
    let currProp = baseNetWorth - oneTimeCost
    const r = 0.0045 // transparent assumed monthly compounded return (~5.5% annual) on investments/growth
    for (let m = 0; m <= horizon; m += horizon === 60 ? 6 : horizon === 24 ? 3 : 1) {
      points.push({
        month: m === 0 ? 'Hoje' : `M+${m}`,
        current: Math.round(currBase),
        proposed: Math.round(currProp),
      })
      const step = horizon === 60 ? 6 : horizon === 24 ? 3 : 1
      for (let k = 0; k < step; k++) {
        currBase = currBase * (1 + r * 0.45) + baseMonthlySurplus
        currProp = currProp * (1 + r * 0.45) + newMonthlySurplus
      }
    }

    const resilienceScore = Math.max(
      15,
      Math.min(
        100,
        Math.round(
          Math.min(newEmergencyMonths / 6, 1) * 45 +
            Math.max(0, Math.min(newMonthlySurplus / 4000, 1)) * 35 +
            (newLiabilities < metrics.totalAssets * 0.65 ? 20 : 8)
        )
      )
    )

    return {
      baseMonthlySurplus,
      newMonthlySurplus,
      monthlyCashFlowImpact,
      newEmergency,
      newEmergencyMonths,
      newLiabilities,
      resilienceScore,
      points,
      endCurrent: points[points.length - 1]?.current || baseNetWorth,
      endProposed: points[points.length - 1]?.proposed || baseNetWorth,
    }
  }, [metrics, oneTimeCost, incomeDelta, expenseDelta, debtDelta, horizon])

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('navGroups.intelligence')}
        title={t('twin.title')}
        description={t('twin.subtitle')}
        actions={
          <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--card)] p-1">
            {([12, 24, 60] as const).map((h) => (
              <button
                key={h}
                onClick={() => setHorizon(h)}
                className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold cursor-pointer ${
                  horizon === h
                    ? 'bg-[#21483C] text-[#F7F5EF] dark:bg-[#91AD9C] dark:text-[#111614]'
                    : 'text-[var(--muted-fg)] hover:text-[var(--fg)]'
                }`}
              >
                {h}m
              </button>
            ))}
          </div>
        }
      />

      <DemoBanner text={t('twin.assumptions')} />

      {/* Scenario presets horizontal pills */}
      <div className="flex flex-wrap gap-2">
        {scenarios.map((sc) => {
          const active = sc.id === selectedPresetId
          return (
            <button
              key={sc.id}
              onClick={() => applyPreset(sc.id)}
              className={`rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium transition cursor-pointer ${
                active
                  ? 'border-[#21483C] bg-[#21483C] text-[#F7F5EF] dark:border-[#91AD9C] dark:bg-[#91AD9C] dark:text-[#111614]'
                  : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted-fg)] hover:text-[var(--fg)]'
              }`}
            >
              {locale === 'pt-BR' ? sc.namePt : sc.nameEn}
            </button>
          )
        })}
      </div>

      {/* Main layout: Sliders + Comparison Chart */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader>
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-[#C5A476]" />
              <CardTitle>Parâmetros ({primary})</CardTitle>
            </div>
            <Button variant="ghost" size="xs" onClick={() => applyPreset(selectedPresetId)}>
              <RotateCcw className="h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <div className="mb-1.5 flex justify-between text-[12.5px]">
                <span className="text-[var(--muted-fg)]">{t('twin.oneTimeCost')}</span>
                <strong className="tabular-nums"><Money amount={oneTimeCost} currency={primary} decimals={0} /></strong>
              </div>
              <input
                type="range"
                min={0}
                max={primary === 'EUR' ? 120000 : 700000}
                step={primary === 'EUR' ? 500 : 2500}
                value={oneTimeCost}
                onChange={(e) => setOneTimeCost(Number(e.target.value))}
                className="w-full accent-[#21483C]"
              />
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-[12.5px]">
                <span className="text-[var(--muted-fg)]">{t('twin.monthlyIncomeDelta')}</span>
                <strong className={`tabular-nums ${incomeDelta >= 0 ? 'text-[#2C6E58]' : 'text-[#B4433B]'}`}>
                  <Money amount={incomeDelta} currency={primary} decimals={0} signed />
                </strong>
              </div>
              <input
                type="range"
                min={primary === 'EUR' ? -7000 : -40000}
                max={primary === 'EUR' ? 5000 : 30000}
                step={primary === 'EUR' ? 100 : 500}
                value={incomeDelta}
                onChange={(e) => setIncomeDelta(Number(e.target.value))}
                className="w-full accent-[#21483C]"
              />
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-[12.5px]">
                <span className="text-[var(--muted-fg)]">{t('twin.monthlyExpenseDelta')}</span>
                <strong className="tabular-nums"><Money amount={expenseDelta} currency={primary} decimals={0} signed /></strong>
              </div>
              <input
                type="range"
                min={primary === 'EUR' ? -2000 : -12000}
                max={primary === 'EUR' ? 3500 : 20000}
                step={primary === 'EUR' ? 50 : 250}
                value={expenseDelta}
                onChange={(e) => setExpenseDelta(Number(e.target.value))}
                className="w-full accent-[#C5A476]"
              />
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-[12.5px]">
                <span className="text-[var(--muted-fg)]">{t('twin.debtDelta')}</span>
                <strong className="tabular-nums"><Money amount={debtDelta} currency={primary} decimals={0} signed /></strong>
              </div>
              <input
                type="range"
                min={primary === 'EUR' ? -50000 : -300000}
                max={primary === 'EUR' ? 450000 : 2500000}
                step={primary === 'EUR' ? 5000 : 25000}
                value={debtDelta}
                onChange={(e) => setDebtDelta(Number(e.target.value))}
                className="w-full accent-[#21483C]"
              />
            </div>

            <div className="rounded-xl bg-[var(--muted)]/50 p-3 text-[11.5px] leading-relaxed text-[var(--muted-fg)]">
              Premissa transparente: crescimento composto ilustrativo de ~2,5% a.a. sobre o patrimônio líquido + superávit mensal projetado ao longo de {horizon} meses.
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-8">
          {/* Impact summary cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Card className="p-4">
              <p className="text-[11px] text-[var(--muted-fg)]">{t('twin.cashFlowImpact')}</p>
              <p className={`mt-1 text-[19px] font-semibold tabular-nums ${simulation.monthlyCashFlowImpact >= 0 ? 'text-[#2C6E58]' : 'text-[#B4433B]'}`}>
                <Money amount={simulation.monthlyCashFlowImpact} currency={primary} decimals={0} signed />
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] text-[var(--muted-fg)]">{t('twin.emergencyImpact')}</p>
              <p className="mt-1 text-[19px] font-semibold tabular-nums">
                {simulation.newEmergencyMonths.toFixed(1)}m
              </p>
              <p className="text-[10.5px] text-[var(--muted-fg)]">atual: {metrics.emergencyMonths.toFixed(1)}m</p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] text-[var(--muted-fg)]">{t('twin.debtImpact')}</p>
              <p className="mt-1 text-[19px] font-semibold tabular-nums">
                <Money amount={simulation.newLiabilities} currency={primary} decimals={0} compact />
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-[11px] text-[var(--muted-fg)]">{t('twin.resilience')}</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="text-[19px] font-bold tabular-nums">{simulation.resilienceScore}</span>
                <Badge variant={simulation.resilienceScore >= 70 ? 'success' : simulation.resilienceScore >= 45 ? 'warning' : 'danger'}>
                  {simulation.resilienceScore >= 70 ? 'Forte' : simulation.resilienceScore >= 45 ? 'Atenção' : 'Risco'}
                </Badge>
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>{t('twin.netWorthProjection')} ({horizon} {t('twin.months')})</CardTitle>
                <CardDescription>
                  {locale === 'pt-BR' ? preset.namePt : preset.nameEn}
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="h-[310px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={simulation.points}>
                  <defs>
                    <linearGradient id="baseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#91AD9C" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#91AD9C" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="propGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#21483C" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#21483C" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="month" tick={{ fill: 'var(--muted-fg)', fontSize: 11.5 }} axisLine={false} tickLine={false} />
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
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Area type="monotone" dataKey="current" name={t('twin.currentSituation')} stroke="#91AD9C" strokeWidth={2} fill="url(#baseGrad)" />
                  <Area type="monotone" dataKey="proposed" name={t('twin.proposedScenario')} stroke="#21483C" strokeWidth={2.5} fill="url(#propGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Side-by-side comparison */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card className="p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-fg)]">{t('twin.currentSituation')}</p>
              <p className="mt-2 text-[24px] font-semibold tabular-nums">
                <Money amount={simulation.endCurrent} currency={primary} decimals={0} />
              </p>
              <p className="mt-1 text-[12px] text-[var(--muted-fg)]">
                Fluxo mensal livre: <Money amount={simulation.baseMonthlySurplus} currency={primary} decimals={0} signed />
              </p>
            </Card>
            <Card className="border-[#21483C]/35 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#C5A476]">{t('twin.proposedScenario')}</p>
              <p className="mt-2 text-[24px] font-semibold tabular-nums">
                <Money amount={simulation.endProposed} currency={primary} decimals={0} />
              </p>
              <p className="mt-1 text-[12px] text-[var(--muted-fg)]">
                Diferença em {horizon}m: <Money amount={simulation.endProposed - simulation.endCurrent} currency={primary} decimals={0} signed />
              </p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
