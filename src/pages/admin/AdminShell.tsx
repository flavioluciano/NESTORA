import React from 'react'
import { Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LogOut, ShieldCheck } from 'lucide-react'
import { NestoraLogo } from '@/components/brand/NestoraLogo'
import { Button } from '@/components/ui/primitives'
import { useAuth } from '@/auth/AuthProvider'

export function AdminShell() {
  const { t } = useTranslation()
  const { user, signOut } = useAuth()

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--fg)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--card)]/95 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <NestoraLogo size="sm" />
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-[13px] font-semibold">
                <ShieldCheck className="h-4 w-4 text-[#21483C] dark:text-[#91AD9C]" />
                {t('admin.consoleTitle')}
              </p>
              <p className="truncate text-[11.5px] text-[var(--muted-fg)]">{user?.email}</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await signOut()
            }}
          >
            <LogOut className="h-4 w-4" />
            {t('settings.signOut')}
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
