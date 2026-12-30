import React from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/auth/AuthProvider'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { SalesPage } from './SalesPage'

export function HomeIndex() {
  const { t } = useTranslation()
  const { configured, ready, session } = useAuth()

  if (configured && !ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-6 text-[13px] text-[var(--muted-fg)]">
        {t('auth.loading')}
      </div>
    )
  }

  if (!session) return <SalesPage />
  return <DashboardPage />
}
