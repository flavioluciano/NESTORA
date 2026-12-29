import React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Check } from 'lucide-react'
import { Badge, Button, Card, DemoBanner, PageHeader, Select } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { formatMoney } from '@/lib/currency'
import type { BillingMarket, PlanId } from '@/types'

const PLAN_PRICES: Record<BillingMarket, Record<PlanId, number>> = {
  IE: { free: 0, plus: 6.99, pro: 12.99 },
  BR: { free: 0, plus: 29.9, pro: 59.9 },
}

export function PlansPage() {
  const { t } = useTranslation()
  const { settings, updateSettings } = useNestoraStore()
  const market = settings.billingMarket
  const currency = market === 'IE' ? 'EUR' : 'BRL'
  const annual = settings.billingCycle === 'annual'

  const plans: { id: PlanId; name: string; highlight?: boolean; features: string[] }[] = [
    {
      id: 'free',
      name: t('plans.freeName'),
      features: ['Gestão financeira básica', '1 membro da família', 'Armazenamento limitado de documentos'],
    },
    {
      id: 'plus',
      name: t('plans.plusName'),
      highlight: true,
      features: [
        'Espaço familiar compartilhado',
        'Documentos inteligentes (IA)',
        'Orçamentos avançados com rollover',
        'Family Twin (simulador)',
        'Sonhos e objetivos compartilhados',
      ],
    },
    {
      id: 'pro',
      name: t('plans.proName'),
      features: [
        'Tudo do Family Plus',
        'Armazenamento expandido',
        'Limites maiores de IA',
        'Relatórios avançados',
        'Life Graph & Legado digital',
        'Projeções estendidas de 60 meses',
      ],
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.account')}
        title={t('plans.title')}
        description={t('plans.subtitle')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={market}
              onChange={(e) => updateSettings({ billingMarket: e.target.value as BillingMarket })}
              className="w-auto"
            >
              <option value="IE">Ireland (EUR)</option>
              <option value="BR">Brasil (BRL)</option>
            </Select>
            <div className="flex rounded-xl border border-[var(--border)] bg-[var(--card)] p-1">
              <button
                onClick={() => updateSettings({ billingCycle: 'monthly' })}
                className={`rounded-lg px-3 py-1 text-[12px] font-medium cursor-pointer ${!annual ? 'bg-[#21483C] text-[#F7F5EF]' : 'text-[var(--muted-fg)]'}`}
              >
                {t('plans.monthly')}
              </button>
              <button
                onClick={() => updateSettings({ billingCycle: 'annual' })}
                className={`rounded-lg px-3 py-1 text-[12px] font-medium cursor-pointer ${annual ? 'bg-[#21483C] text-[#F7F5EF]' : 'text-[var(--muted-fg)]'}`}
              >
                {t('plans.annual')}
              </button>
            </div>
          </div>
        }
      />

      <DemoBanner text="Pagamentos e alterações de plano são simulados neste protótipo." />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {plans.map((p) => {
          const base = PLAN_PRICES[market][p.id]
          const price = annual ? base * 0.8 : base
          const isCurrent = settings.currentPlan === p.id
          return (
            <Card
              key={p.id}
              className={`p-6 flex flex-col justify-between ${
                p.highlight ? 'border-[#C5A476] ring-1 ring-[#C5A476]/40 shadow-[var(--shadow-card)]' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-[19px] font-semibold">{p.name}</h3>
                  {isCurrent && <Badge variant="forest">{t('plans.currentPlan')}</Badge>}
                  {!isCurrent && p.highlight && <Badge variant="champagne">Popular</Badge>}
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-[36px] font-semibold tracking-[-0.03em] tabular-nums">
                    {formatMoney(price, currency, settings.language)}
                  </span>
                  <span className="text-[13px] text-[var(--muted-fg)]">{t('plans.perMonth')}</span>
                </div>
                <ul className="mt-6 space-y-2.5 text-[13px]">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2C6E58] dark:text-[#7CD0B0]" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Button
                className="mt-7 w-full"
                variant={isCurrent ? 'outline' : p.highlight ? 'champagne' : 'primary'}
                disabled={isCurrent}
                onClick={() => {
                  updateSettings({ currentPlan: p.id })
                  toast.success(t('plans.simulatedCheckout'))
                }}
              >
                {isCurrent ? t('plans.currentPlan') : t('plans.choosePlan')}
              </Button>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
