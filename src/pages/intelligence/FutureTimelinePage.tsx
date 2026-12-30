import React, { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, Calendar, FileClock, Landmark, Palmtree, Receipt, RefreshCw, Target } from 'lucide-react'
import { Badge, Card, EmptyState, Money, PageHeader } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useFamilyMetrics } from '@/hooks/useFamilyMetrics'
import { convertCurrency } from '@/lib/currency'
import { formatDate } from '@/lib/format'

const TYPE_ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  bill: Receipt,
  renewal: RefreshCw,
  document: FileClock,
  maintenance: Landmark,
  holiday: Palmtree,
  goal: Target,
  birthday: Calendar,
  appointment: Calendar,
}

export function FutureTimelinePage() {
  const { t } = useTranslation()
  const { settings, events } = useNestoraStore()
  const metrics = useFamilyMetrics()
  const primary = settings.primaryCurrency
  const [viewMode, setViewMode] = useState<'monthly' | 'quarterly' | 'annual'>('annual')

  const timelineItems = useMemo(() => {
    const sorted = [...events].sort((a, b) => (a.date > b.date ? 1 : -1))
    const cutoff = viewMode === 'monthly' ? '2027-01-31' : viewMode === 'quarterly' ? '2027-03-31' : '2028-12-31'
    let runningBalance = metrics.availableBalance
    return sorted
      .filter((ev) => ev.date <= cutoff)
      .map((ev) => {
        const delta = ev.amount ? convertCurrency(ev.amount, ev.currency || 'EUR', primary) : 0
        if (ev.type === 'bill' || ev.type === 'renewal' || ev.type === 'maintenance' || ev.type === 'holiday') {
          runningBalance -= delta
        }
        const conflict = delta > convertCurrency(2000, 'EUR', primary)
        return { ...ev, delta, projectedAfter: runningBalance, conflict }
      })
  }, [events, viewMode, metrics.availableBalance, primary])

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.intelligence')}
        title={t('futureTimeline.title')}
        description={t('futureTimeline.subtitle')}
        actions={
          <div className="flex rounded-xl border border-[var(--border)] bg-[var(--card)] p-1">
            {(['monthly', 'quarterly', 'annual'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setViewMode(m)}
                className={`rounded-lg px-3 py-1.5 text-[12px] font-semibold cursor-pointer ${
                  viewMode === m
                    ? 'bg-[#21483C] text-[#F7F5EF] dark:bg-[#91AD9C] dark:text-[#111614]'
                    : 'text-[var(--muted-fg)]'
                }`}
              >
                {t(`futureTimeline.${m}`)}
              </button>
            ))}
          </div>
        }
      />

      {timelineItems.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={t('futureTimeline.emptyTitle')}
          description={t('futureTimeline.empty')}
        />
      ) : (
      <div className="relative pl-6 sm:pl-10">
        <div className="absolute left-2.5 top-2 bottom-2 w-px bg-[var(--border)] sm:left-4" />
        <div className="space-y-4">
          {timelineItems.map((ev) => {
            const Icon = TYPE_ICON[ev.type] || Calendar
            return (
              <div key={ev.id} className="relative">
                <span
                  className={`absolute -left-[22px] top-4 flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-[var(--bg)] sm:-left-[34px] sm:h-6 sm:w-6 ${
                    ev.conflict ? 'bg-[#B57F35] text-white' : 'bg-[#21483C] text-[#F7F5EF] dark:bg-[#91AD9C] dark:text-[#111614]'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                </span>
                <Card className={`p-4 sm:p-5 ${ev.conflict ? 'border-[#C5A476]/60' : ''}`}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11.5px] font-semibold text-[#C5A476] tabular-nums">
                          {formatDate(ev.date, settings.language, settings.timezone, 'medium')}
                        </span>
                        <Badge variant="outline" className="capitalize">{ev.type}</Badge>
                        {ev.conflict && (
                          <Badge variant="warning">
                            <AlertTriangle className="h-3 w-3" />
                            Alto impacto
                          </Badge>
                        )}
                      </div>
                      <h3 className="mt-1 text-[15px] font-semibold">{ev.title}</h3>
                      {ev.conflict && (
                        <p className="mt-0.5 text-[11.5px] text-[#9E7E50]">
                          {t('futureTimeline.conflictWarning')}
                        </p>
                      )}
                    </div>
                    <div className="sm:text-right shrink-0">
                      {ev.amount && ev.currency && (
                        <p className="text-[16px] font-semibold tabular-nums">
                          <Money amount={ev.amount} currency={ev.currency} />
                        </p>
                      )}
                      <p className="text-[11px] text-[var(--muted-fg)]">
                        {t('futureTimeline.projectedBalance')}: <Money amount={ev.projectedAfter} currency={primary} decimals={0} />
                      </p>
                    </div>
                  </div>
                </Card>
              </div>
            )
          })}
        </div>
      </div>
      )}
    </div>
  )
}
