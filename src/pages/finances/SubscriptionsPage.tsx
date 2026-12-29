import React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Badge, Button, Card, Money, PageHeader } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { useFamilyMetrics } from '@/hooks/useFamilyMetrics'
import { formatDate } from '@/lib/format'

export function SubscriptionsPage() {
  const { t } = useTranslation()
  const { settings, subscriptions, updateSubscriptionStatus } = useNestoraStore()
  const confirm = useConfirm()
  const metrics = useFamilyMetrics()
  const primary = settings.primaryCurrency

  const cancelCount = subscriptions.filter((s) => s.status === 'cancel_candidate').length

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.finances')}
        title={t('finances.subscriptionsTitle')}
        description={t('finances.subscriptionsSub')}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-[11.5px] text-[var(--muted-fg)]">{t('finances.monthlyBurn')}</p>
          <p className="mt-1 text-[26px] font-semibold"><Money amount={metrics.monthlySubscriptions} currency={primary} /></p>
        </Card>
        <Card className="p-5">
          <p className="text-[11.5px] text-[var(--muted-fg)]">{t('finances.annualBurn')}</p>
          <p className="mt-1 text-[26px] font-semibold"><Money amount={metrics.monthlySubscriptions * 12} currency={primary} decimals={0} /></p>
        </Card>
        <Card className="p-5">
          <p className="text-[11.5px] text-[var(--muted-fg)]">Candidatas a revisão</p>
          <p className="mt-1 text-[26px] font-semibold text-[#B57F35] tabular-nums">{cancelCount}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {subscriptions.map((sub) => (
          <Card key={sub.id} className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[13px] font-bold text-[#F7F5EF]"
                style={{ backgroundColor: sub.color }}
              >
                {sub.logoInitials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold">{sub.name}</p>
                <p className="text-[11.5px] text-[var(--muted-fg)]">
                  {sub.provider} · {t('finances.nextBilling')}: {formatDate(sub.nextBillingDate, settings.language, settings.timezone, 'dayMonth')} · {sub.cycle === 'annual' ? t('finances.cycleAnnual') : t('finances.cycleMonthly')}
                </p>
                {sub.notes && <p className="mt-0.5 text-[11px] text-[#9E7E50]">{sub.notes}</p>}
              </div>
            </div>
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <span className="text-[15px] font-semibold tabular-nums">
                <Money amount={sub.amount} currency={sub.currency} />
              </span>
              <div className="flex items-center gap-1.5">
                <Badge variant={sub.status === 'active' ? 'success' : sub.status === 'cancel_candidate' ? 'warning' : 'default'}>
                  {t(`status.${sub.status}`)}
                </Badge>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={async () => {
                    const next = sub.status === 'paused' ? 'active' : 'paused'
                    const ok = await confirm({
                      message:
                        next === 'paused'
                          ? t('app.confirmPauseNamed', { name: sub.name })
                          : t('app.confirmResumeNamed', { name: sub.name }),
                    })
                    if (!ok) return
                    updateSubscriptionStatus(sub.id, next)
                    toast.success(`${sub.name} → ${t(`status.${next}`)}`)
                  }}
                >
                  {sub.status === 'paused' ? t('app.resume') : t('app.pause')}
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
