import React from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/auth/AuthProvider'
import { RequireFamilyApp } from '@/auth/RequireFamilyApp'
import { AppShell } from '@/components/layout/AppShell'

export function FamilyLayout() {
  const { t } = useTranslation()
  const location = useLocation()
  const { configured, ready, session } = useAuth()

  if (configured && !ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-6 text-[13px] text-[var(--muted-fg)]">
        {t('auth.loading')}
      </div>
    )
  }

  if (!session) {
    if (location.pathname === '/') return <Outlet />
    return <Navigate to="/" replace />
  }

  return (
    <RequireFamilyApp>
      <AppShell />
    </RequireFamilyApp>
  )
}
