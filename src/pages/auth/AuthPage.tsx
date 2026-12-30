import React, { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, Check, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import { NestoraLogo } from '@/components/brand/NestoraLogo'
import { Button, Input } from '@/components/ui/primitives'
import { useAuth } from '@/auth/AuthProvider'
import type { Language } from '@/types'

export function AuthPage() {
  const { t, i18n } = useTranslation()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const { configured, ready, session, signIn, signUp, isSuperAdmin } = useAuth()
  const reduce = useReducedMotion()
  const [mode, setMode] = useState<'signin' | 'signup'>(searchParams.get('mode') === 'signup' ? 'signup' : 'signin')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const language = (i18n.language === 'en-IE' ? 'en-IE' : 'pt-BR') as Language

  const from = (location.state as { from?: string } | null)?.from || '/'

  useEffect(() => {
    setMode(searchParams.get('mode') === 'signup' ? 'signup' : 'signin')
  }, [searchParams])

  const switchMode = (next: 'signin' | 'signup') => {
    setMode(next)
    setSearchParams(next === 'signup' ? { mode: 'signup' } : {}, { replace: true })
  }

  const toggleLanguage = () => {
    const next = language === 'pt-BR' ? 'en-IE' : 'pt-BR'
    void i18n.changeLanguage(next)
    document.documentElement.lang = next
  }

  if (configured && session && !ready) {
    return (
      <div className="relative flex min-h-dvh items-center justify-center bg-[var(--bg)] px-6 text-[13px] text-[var(--muted-fg)]">
        <div className="pointer-events-none absolute inset-0 sales-grain" />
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
    <div className="relative min-h-dvh overflow-x-hidden bg-[var(--bg)] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div className="pointer-events-none absolute inset-0 sales-grain" />
      <div className="relative grid min-h-dvh md:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)]">
        <aside className="relative hidden overflow-hidden bg-[#17342B] text-[#F7F5EF] md:flex md:h-dvh md:flex-col md:justify-between md:px-8 md:py-7 lg:px-12 lg:py-10">
          <div className="sales-orb left-[-70px] top-10 h-56 w-56 bg-[#2B5D4D]/40" />
          <div className="sales-orb right-[-30px] top-24 h-64 w-64 bg-[#C5A476]/20" />
          <div className="sales-orb bottom-0 left-1/3 h-48 w-48 bg-[#21483C]/50" />
          <div className="pointer-events-none absolute inset-0 bg-nestora-hero opacity-[0.18]" />
          <div className="relative">
            <Link to="/" aria-label="Nestora">
              <NestoraLogo size="sm" tone="light" />
            </Link>
            <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-[#C5A476]/35 bg-[#C5A476]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E2C9A0] lg:mt-8">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C5A476]" />
              {t('landing.eyebrow')}
            </p>
            <h2 className="mt-4 max-w-md font-editorial text-[30px] leading-[0.98] tracking-[-0.03em] lg:mt-5 lg:text-[44px]">
              {t('landing.heroTitle')}
            </h2>
            <p className="mt-3 max-w-md text-[13px] leading-relaxed text-[#D5E0DA] lg:mt-4 lg:text-[13.5px]">{t('landing.heroSub')}</p>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[12px] font-medium text-[#C9D7D0]">
              {[t('landing.trust1'), t('landing.trust2'), t('landing.trust3')].map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-[#C5A476]" />
                  {item}
                </span>
              ))}
            </div>
          </div>

          <motion.div
            className="relative mt-8 max-w-md pt-6"
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="sales-float-delayed absolute left-3 top-0 z-10 rounded-2xl border border-white/20 bg-[#1C3B32] px-3 py-2 shadow-[var(--shadow-hero)]">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E2C9A0]">{t('landing.artifactClose')}</p>
              <p className="mt-0.5 text-[12.5px] font-semibold">{t('landing.artifactCloseValue')}</p>
            </div>
            <div className="sales-float absolute -right-16 top-24 z-10 hidden rounded-2xl border border-[#C5A476]/35 bg-[var(--card)] px-3 py-2 text-[var(--fg)] shadow-[var(--shadow-card)] lg:block">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9E7E50]">{t('landing.artifactVault')}</p>
              <p className="mt-0.5 text-[12.5px] font-semibold">{t('landing.artifactVaultValue')}</p>
            </div>
            <div className="sales-shine relative overflow-hidden rounded-[28px] border border-white/15 bg-[#132820] p-4 shadow-[var(--shadow-hero)] lg:p-5">
              <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-[#E2C9A0]">
                <span>{t('landing.previewLabel')}</span>
                <span>EUR</span>
              </div>
              <p className="mt-3 font-editorial text-[24px] leading-none lg:mt-4 lg:text-[26px]">{t('landing.previewGreeting')}</p>
              <div className="mt-4 rounded-2xl bg-white/10 p-3.5 lg:p-4">
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#C9D7D0]">{t('landing.previewNet')}</p>
                <p className="mt-1.5 text-[26px] font-semibold tabular-nums lg:text-[28px]">€ 184.200</p>
                <div className="mt-3 flex h-8 items-end gap-1.5 lg:mt-4 lg:h-10">
                  {[38, 52, 44, 61, 57, 73, 68, 80, 74, 88].map((h, i) => (
                    <span
                      key={i}
                      className="flex-1 rounded-t-sm bg-gradient-to-t from-[#C5A476]/40 to-[#E2C9A0]"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/10 p-3.5">
                  <p className="text-[11px] text-[#C9D7D0]">{t('landing.previewCash')}</p>
                  <p className="mt-1.5 text-[18px] font-semibold tabular-nums">€ 6.480</p>
                </div>
                <div className="rounded-2xl border border-[#C5A476]/30 bg-[#C5A476]/10 p-3.5">
                  <p className="text-[11px] text-[#E2C9A0]">{t('landing.previewGoal')}</p>
                  <p className="mt-1.5 text-[18px] font-semibold tabular-nums">68%</p>
                </div>
              </div>
            </div>
          </motion.div>
        </aside>

        <main className="relative flex items-center justify-center px-4 py-8 sm:px-8">
          <div className="sales-orb left-[-40px] top-16 h-40 w-40 bg-[#21483C]/12 md:hidden" />
          <div className="sales-orb right-[-20px] bottom-10 h-44 w-44 bg-[#C5A476]/16" />
          <motion.div
            className="relative w-full max-w-md"
            initial={reduce ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mb-5 flex items-center justify-between gap-3">
              <Link to="/" className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--muted-fg)] transition hover:text-[var(--fg)]">
                <ArrowLeft className="h-3.5 w-3.5" />
                {t('auth.backHome')}
              </Link>
              <button
                type="button"
                onClick={toggleLanguage}
                className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11px] font-semibold"
              >
                {language === 'pt-BR' ? 'PT' : 'EN'}
              </button>
            </div>

            <div className="mb-4 grid grid-cols-2 items-stretch gap-2 md:hidden">
              <div className="sales-float-delayed flex h-full flex-col justify-center rounded-2xl border border-[var(--border)] bg-[var(--card)]/95 px-3 py-2 shadow-[var(--shadow-soft)]">
                <p className="text-[10px] font-semibold uppercase leading-tight tracking-[0.12em] text-[#9E7E50]">{t('landing.artifactClose')}</p>
                <p className="mt-0.5 text-[12.5px] font-semibold">{t('landing.artifactCloseValue')}</p>
              </div>
              <div className="sales-float flex h-full flex-col justify-center rounded-2xl border border-[#C5A476]/35 bg-[#17342B] px-3 py-2 text-[#F7F5EF] shadow-[var(--shadow-hero)]">
                <p className="text-[10px] font-semibold uppercase leading-tight tracking-[0.12em] text-[#E2C9A0]">{t('landing.artifactVault')}</p>
                <p className="mt-0.5 text-[12.5px] font-semibold">{t('landing.artifactVaultValue')}</p>
              </div>
            </div>

            <div className="rounded-[28px] border border-[var(--border)] bg-[var(--card)]/95 p-6 shadow-[var(--shadow-card)] backdrop-blur-sm sm:p-8">
              <div className="mb-6 flex justify-center md:hidden">
                <Link to="/" aria-label="Nestora">
                  <NestoraLogo size="lg" showTagline />
                </Link>
              </div>
              <h1 className="text-center font-editorial text-[30px] leading-none text-[var(--fg)] sm:text-[34px]">
                {mode === 'signin' ? t('auth.signInTitle') : t('auth.signUpTitle')}
              </h1>
              <p className="mt-3 text-center text-[13px] leading-relaxed text-[var(--muted-fg)]">{t('auth.subtitle')}</p>

              <form className="mt-6 space-y-3.5" onSubmit={submit}>
                {mode === 'signup' && (
                  <div>
                    <label className="mb-1.5 block text-[12px] font-medium text-[var(--muted-fg)]">{t('auth.fullName')}</label>
                    <Input className="h-11" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" />
                  </div>
                )}
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-[var(--muted-fg)]">{t('auth.email')}</label>
                  <Input
                    className="h-11"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-[var(--muted-fg)]">{t('auth.password')}</label>
                  <div className="relative">
                    <Input
                      className="h-11 pr-11"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[var(--muted-fg)] transition hover:text-[var(--fg)]"
                      onClick={() => setShowPassword((open) => !open)}
                      aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {mode === 'signup' && (
                    <p className="mt-1.5 text-[11.5px] text-[var(--muted-fg)]">{t('auth.passwordHint')}</p>
                  )}
                </div>
                <Button type="submit" size="lg" className="sales-shine w-full" disabled={busy || !configured}>
                  {busy ? t('auth.working') : mode === 'signin' ? t('auth.signIn') : t('auth.signUp')}
                </Button>
              </form>

              <button
                type="button"
                className="mt-4 w-full text-center text-[12.5px] font-medium text-[#21483C] dark:text-[#91AD9C]"
                onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}
              >
                {mode === 'signin' ? t('auth.needAccount') : t('auth.haveAccount')}
              </button>
            </div>
          </motion.div>
        </main>
      </div>
    </div>
  )
}
