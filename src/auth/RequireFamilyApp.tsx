import React from 'react'
import { Navigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '@/auth/AuthProvider'

export function RequireFamilyApp({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation()
  const { ready, isSuperAdmin } = useAuth()

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-6 text-[13px] text-[var(--muted-fg)]">
        {t('auth.loading')}
      </div>
    )
  }

  if (isSuperAdmin) return <Navigate to="/admin" replace />
  return <>{children}</>
}
