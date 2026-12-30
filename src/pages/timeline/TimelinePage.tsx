import React from 'react'
import { useTranslation } from 'react-i18next'
import { Badge, Card, EmptyState, MemberAvatar, PageHeader } from '@/components/ui/primitives'
import { Activity } from 'lucide-react'
import { useNestoraStore } from '@/store/useNestoraStore'
import { formatRelativeTime } from '@/lib/format'

export function TimelinePage() {
  const { t } = useTranslation()
  const { activity, members, settings } = useNestoraStore()

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('navGroups.overview')}
        title={t('nav.timeline')}
        description="Histórico cronológico unificado das ações recentes da família."
      />
      {activity.length === 0 ? (
        <EmptyState
          icon={Activity}
          title={t('timeline.emptyTitle')}
          description={t('timeline.empty')}
        />
      ) : (
      <div className="space-y-3">
        {activity.map((act) => {
          const member = members.find((m) => m.id === act.actorId)
          return (
            <Card key={act.id} className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {member && <MemberAvatar initials={member.initials} color={member.avatarColor} size="sm" />}
                <div>
                  <p className="text-[13.5px]">
                    <span className="font-semibold">{member?.name || 'Família'}</span>{' '}
                    <span className="text-[var(--muted-fg)]">· {act.targetLabel}</span>
                  </p>
                  <p className="text-[11px] text-[var(--muted-fg)]">{formatRelativeTime(act.timestamp, settings.language)}</p>
                </div>
              </div>
              <Badge variant="outline" className="capitalize">{act.module}</Badge>
            </Card>
          )
        })}
      </div>
      )}
    </div>
  )
}
