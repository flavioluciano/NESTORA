import React, { useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { NestoraLogo } from '@/components/brand/NestoraLogo'
import { Button, Input } from '@/components/ui/primitives'
import { useAuth } from '@/auth/AuthProvider'

export function AuthPage() {
  const { t } = useTranslation()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { configured, ready, session, signIn, signUp, isSuperAdmin } = useAuth()
  const [mode, setMode] = useState<'signin' | 'signup'>(searchParams.get('mode') === 'signup' ? 'signup' : 'signin')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  const from = (location.state as { from?: string } | null)?.from || '/'

  if (configured && session && !ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg)] px-6 text-[13px] text-[var(--muted-fg)]">
        {t('auth.loading')}
      </div>
    )
  }

  if (configured && ready && session) {
    const destination = isSuperAdmin ? '/admin' : from === '/admin' || from.startsWith('/admin') ? '/' : from
    return <Navigate to={destination} replace />
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!email.trim() || password.length < 6) {
      toast.error(t('auth.invalidForm'))
      return
    }
    setBusy(true)
    try {
      if (mode === 'signup') {
        await signUp(email.trim(), password, fullName.trim() || email.trim())
        toast.success(t('auth.signedUp'))
      } else {
        await signIn(email.trim(), password)
        toast.success(t('auth.signedIn'))
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : t('auth.genericError')
      toast.error(message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-4 py-10 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-card)] sm:p-8">
        <div className="mb-6 flex justify-center">
          <Link to="/" aria-label="Nestora">
            <NestoraLogo size="lg" showTagline />
          </Link>
        </div>
        <h1 className="text-center font-serif text-[28px] text-[var(--fg)]">
          {mode === 'signin' ? t('auth.signInTitle') : t('auth.signUpTitle')}
        </h1>
        <p className="mt-2 text-center text-[13px] leading-relaxed text-[var(--muted-fg)]">
          {t('auth.subtitle')}
        </p>

        <form className="mt-6 space-y-3" onSubmit={submit}>
          {mode === 'signup' && (
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('auth.fullName')}</label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
            </div>
          )}
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('auth.email')}</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('auth.password')}</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              required
              minLength={6}
            />
          </div>
          <Button type="submit" className="w-full" disabled={busy || !configured}>
            {busy ? t('auth.working') : mode === 'signin' ? t('auth.signIn') : t('auth.signUp')}
          </Button>
        </form>

        <button
          type="button"
          className="mt-4 w-full text-center text-[12.5px] font-medium text-[#21483C] dark:text-[#91AD9C]"
          onClick={() => setMode((current) => (current === 'signin' ? 'signup' : 'signin'))}
        >
          {mode === 'signin' ? t('auth.needAccount') : t('auth.haveAccount')}
        </button>
      </div>
    </div>
  )
}
