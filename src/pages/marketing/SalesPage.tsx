import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  Home,
  Lock,
  Menu,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react'
import { NestoraLogo } from '@/components/brand/NestoraLogo'
import { Button } from '@/components/ui/primitives'
import { formatMoney } from '@/lib/currency'
import { cn } from '@/lib/utils'
import type { BillingMarket, Language, PlanId } from '@/types'

const PLAN_PRICES: Record<BillingMarket, Record<PlanId, number>> = {
  IE: { free: 0, plus: 6.99, pro: 12.99 },
  BR: { free: 0, plus: 29.9, pro: 59.9 },
}

function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  const reduce = useReducedMotion()
  if (reduce) return <div className={className}>{children}</div>
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 32 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-70px' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

export function SalesPage() {
  const { t, i18n } = useTranslation()
  const reduce = useReducedMotion()
  const [menuOpen, setMenuOpen] = useState(false)
  const [market, setMarket] = useState<BillingMarket>('IE')
  const [annual, setAnnual] = useState(false)
  const [openFaq, setOpenFaq] = useState(0)
  const [scrolled, setScrolled] = useState(false)
  const language = (i18n.language === 'en-IE' ? 'en-IE' : 'pt-BR') as Language
  const currency = market === 'IE' ? 'EUR' : 'BRL'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const features = [
    { icon: Wallet, title: t('landing.featFinanceTitle'), body: t('landing.featFinanceBody') },
    { icon: FileText, title: t('landing.featDocsTitle'), body: t('landing.featDocsBody') },
    { icon: Users, title: t('landing.featFamilyTitle'), body: t('landing.featFamilyBody') },
    { icon: Home, title: t('landing.featWealthTitle'), body: t('landing.featWealthBody') },
    { icon: Sparkles, title: t('landing.featIntelTitle'), body: t('landing.featIntelBody') },
    { icon: ShieldCheck, title: t('landing.featProtectTitle'), body: t('landing.featProtectBody') },
  ]

  const faqs = [
    { q: t('landing.faq1Q'), a: t('landing.faq1A') },
    { q: t('landing.faq2Q'), a: t('landing.faq2A') },
    { q: t('landing.faq3Q'), a: t('landing.faq3A') },
    { q: t('landing.faq4Q'), a: t('landing.faq4A') },
    { q: t('landing.faq5Q'), a: t('landing.faq5A') },
  ]

  const marquee = [
    t('landing.marquee1'),
    t('landing.marquee2'),
    t('landing.marquee3'),
    t('landing.marquee4'),
    t('landing.marquee5'),
    t('landing.marquee6'),
    t('landing.marquee7'),
    t('landing.marquee8'),
  ]

  const plans = useMemo(
    () => [
      { id: 'free' as const, name: t('landing.freeName'), items: [t('landing.free1'), t('landing.free2'), t('landing.free3')] },
      {
        id: 'plus' as const,
        name: t('landing.plusName'),
        highlight: true,
        items: [t('landing.plus1'), t('landing.plus2'), t('landing.plus3'), t('landing.plus4')],
      },
      { id: 'pro' as const, name: t('landing.proName'), items: [t('landing.pro1'), t('landing.pro2'), t('landing.pro3'), t('landing.pro4')] },
    ],
    [t]
  )

  const toggleLanguage = () => {
    const next = language === 'pt-BR' ? 'en-IE' : 'pt-BR'
    void i18n.changeLanguage(next)
    document.documentElement.lang = next
  }

  const nav = [
    { href: '#produto', label: t('landing.navProduct') },
    { href: '#como', label: t('landing.navHow') },
    { href: '#planos', label: t('landing.navPricing') },
    { href: '#faq', label: t('landing.navFaq') },
  ]

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-[var(--bg)] text-[var(--fg)]">
      <div className="pointer-events-none absolute inset-0 sales-grain" />
      <header
        className={cn(
          'sticky top-0 z-40 pt-[env(safe-area-inset-top)] transition-all duration-300',
          scrolled
            ? 'border-b border-[var(--border)] bg-[var(--bg)]/88 shadow-[var(--shadow-soft)] backdrop-blur-xl'
            : 'border-b border-transparent bg-[var(--bg)]/55 backdrop-blur-md'
        )}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" aria-label="Nestora">
            <NestoraLogo size="sm" showTagline />
          </Link>
          <nav className="hidden items-center gap-7 text-[13px] font-medium text-[var(--muted-fg)] lg:flex">
            {nav.map((item) => (
              <a key={item.href} href={item.href} className="transition hover:text-[var(--fg)]">
                {item.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLanguage}
              className="rounded-xl border border-[var(--border)] bg-[var(--card)] px-2.5 py-1.5 text-[11px] font-semibold"
            >
              {language === 'pt-BR' ? 'PT' : 'EN'}
            </button>
            <Link to="/login" className="hidden sm:inline-flex">
              <Button variant="ghost" size="sm">
                {t('landing.signIn')}
              </Button>
            </Link>
            <Link to="/login?mode=signup" className="hidden sm:inline-flex">
              <Button size="sm">{t('landing.start')}</Button>
            </Link>
            <button
              type="button"
              className="rounded-xl p-2 lg:hidden"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label={menuOpen ? t('app.closeMenu') : t('app.openMenu')}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="border-t border-[var(--border)] bg-[var(--card)] px-4 py-4 lg:hidden">
            <div className="flex flex-col gap-3 text-[14px] font-medium">
              {nav.map((item) => (
                <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>
                  {item.label}
                </a>
              ))}
              <Link to="/login" onClick={() => setMenuOpen(false)}>
                {t('landing.signIn')}
              </Link>
              <Link to="/login?mode=signup" onClick={() => setMenuOpen(false)}>
                <Button className="w-full">{t('landing.start')}</Button>
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="relative">
        <section className="relative overflow-hidden">
          <div className="sales-orb left-[-80px] top-10 h-64 w-64 bg-[#21483C]/25" />
          <div className="sales-orb right-[-40px] top-24 h-72 w-72 bg-[#C5A476]/25" />
          <div className="sales-orb bottom-0 left-1/3 h-56 w-56 bg-[#2B5D4D]/15" />
          <div className="pointer-events-none absolute inset-0 bg-nestora-hero opacity-[0.16]" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:pb-24 lg:pt-20">
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="inline-flex items-center gap-2 rounded-full border border-[#C5A476]/35 bg-[#C5A476]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7E50]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#C5A476]" />
                {t('landing.eyebrow')}
              </p>
              <h1 className="mt-5 max-w-xl font-editorial text-[42px] leading-[0.96] tracking-[-0.03em] sm:text-[60px]">
                {t('landing.heroTitle')}
              </h1>
              <p className="mt-5 max-w-lg text-[15.5px] leading-relaxed text-[var(--muted-fg)]">{t('landing.heroSub')}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/login?mode=signup">
                  <Button size="lg" className="sales-shine">
                    {t('landing.heroPrimary')}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <a href="#produto">
                  <Button size="lg" variant="outline">
                    {t('landing.heroSecondary')}
                  </Button>
                </a>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[12px] font-medium text-[var(--muted-fg)]">
                {[t('landing.trust1'), t('landing.trust2'), t('landing.trust3')].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-[#2C6E58]" />
                    {item}
                  </span>
                ))}
              </div>
            </motion.div>

            <motion.div
              className="relative"
              initial={reduce ? false : { opacity: 0, y: 36, rotate: 1.5 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="absolute -inset-8 rounded-[40px] bg-[#21483C]/15 blur-3xl" />
              <div className="sales-float-delayed absolute -left-4 -top-8 z-10 hidden rounded-2xl border border-white/50 bg-[var(--card)]/95 px-3 py-2 shadow-[var(--shadow-card)] lg:block">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9E7E50]">{t('landing.artifactClose')}</p>
                <p className="mt-0.5 text-[12.5px] font-semibold">{t('landing.artifactCloseValue')}</p>
              </div>
              <div className="sales-float absolute -right-3 -bottom-7 z-10 hidden rounded-2xl border border-[#C5A476]/35 bg-[#17342B] px-3 py-2 text-[#F7F5EF] shadow-[var(--shadow-hero)] lg:block">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#E2C9A0]">{t('landing.artifactVault')}</p>
                <p className="mt-0.5 text-[12.5px] font-semibold">{t('landing.artifactVaultValue')}</p>
              </div>
              <div className="sales-shine relative overflow-hidden rounded-[28px] border border-white/40 bg-[#17342B] p-5 text-[#F7F5EF] shadow-[var(--shadow-hero)]">
                <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.16em] text-[#E2C9A0]">
                  <span>{t('landing.previewLabel')}</span>
                  <span>EUR</span>
                </div>
                <p className="mt-5 pr-8 font-editorial text-[28px] leading-none">{t('landing.previewGreeting')}</p>
                <div className="mt-6 rounded-2xl bg-white/10 p-4">
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#C9D7D0]">{t('landing.previewNet')}</p>
                  <p className="mt-2 text-[34px] font-semibold tabular-nums">€ 184.200</p>
                  <div className="mt-4 flex h-12 items-end gap-1.5">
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
                  <div className="rounded-2xl bg-white/10 p-4">
                    <p className="text-[11px] text-[#C9D7D0]">{t('landing.previewCash')}</p>
                    <p className="mt-2 text-[20px] font-semibold tabular-nums">€ 6.480</p>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4">
                    <p className="text-[11px] text-[#C9D7D0]">{t('landing.previewBills')}</p>
                    <p className="mt-2 text-[20px] font-semibold tabular-nums">4</p>
                  </div>
                </div>
                <div className="mt-3 rounded-2xl border border-[#C5A476]/30 bg-[#C5A476]/10 p-4">
                  <div className="flex items-center justify-between text-[12px]">
                    <span>{t('landing.previewGoal')}</span>
                    <span className="tabular-nums">68%</span>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      className="h-full rounded-full bg-[#C5A476]"
                      initial={reduce ? { width: '68%' } : { width: 0 }}
                      animate={{ width: '68%' }}
                      transition={{ duration: 1.1, delay: 0.4, ease: 'easeOut' }}
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="overflow-hidden border-y border-[var(--border)] bg-[#17342B] py-4 text-[#F7F5EF]">
          <div className="flex w-max sales-marquee gap-8 pr-8">
            {[...marquee, ...marquee].map((item, index) => (
              <span key={`${item}-${index}`} className="inline-flex items-center gap-8 text-[12px] font-semibold uppercase tracking-[0.18em] text-[#E2C9A0]">
                {item}
                <span className="h-1 w-1 rounded-full bg-[#C5A476]" />
              </span>
            ))}
          </div>
        </section>

        <section className="border-b border-[var(--border)] bg-[var(--card)]/70">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-[0.9fr_1.1fr]">
            <Reveal>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7E50]">{t('landing.problemEyebrow')}</p>
              <h2 className="mt-3 font-editorial text-[36px] leading-tight sm:text-[44px]">{t('landing.problemTitle')}</h2>
              <p className="mt-4 text-[15px] leading-relaxed text-[var(--muted-fg)]">{t('landing.problemBody')}</p>
            </Reveal>
            <div className="grid gap-4">
              {[
                [t('landing.problem1Title'), t('landing.problem1Body')],
                [t('landing.problem2Title'), t('landing.problem2Body')],
                [t('landing.problem3Title'), t('landing.problem3Body')],
              ].map(([title, body], index) => (
                <Reveal key={title} delay={index * 0.08}>
                  <div className="sales-card-lift rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5">
                    <p className="text-[11px] font-semibold text-[#C5A476]">0{index + 1}</p>
                    <h3 className="mt-2 text-[16px] font-semibold">{title}</h3>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--muted-fg)]">{body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="produto" className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <Reveal>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7E50]">{t('landing.productEyebrow')}</p>
            <h2 className="mt-3 max-w-2xl font-editorial text-[36px] leading-tight sm:text-[46px]">{t('landing.productTitle')}</h2>
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[var(--muted-fg)]">{t('landing.productBody')}</p>
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <Reveal key={feature.title} delay={index * 0.06}>
                  <article className="sales-card-lift h-full rounded-[24px] border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-soft)]">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#21483C] text-[#F7F5EF] shadow-[0_10px_24px_-12px_rgba(33,72,60,0.8)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-5 text-[17px] font-semibold">{feature.title}</h3>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--muted-fg)]">{feature.body}</p>
                  </article>
                </Reveal>
              )
            })}
          </div>
        </section>

        <section id="como" className="relative overflow-hidden bg-[#17342B] text-[#F7F5EF]">
          <div className="sales-orb right-10 top-0 h-48 w-48 bg-[#C5A476]/20" />
          <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <Reveal>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E2C9A0]">{t('landing.howEyebrow')}</p>
              <h2 className="mt-3 max-w-2xl font-editorial text-[36px] leading-tight sm:text-[46px]">{t('landing.howTitle')}</h2>
            </Reveal>
            <div className="mt-10 grid gap-4 lg:grid-cols-3">
              {[
                [t('landing.how1Title'), t('landing.how1Body')],
                [t('landing.how2Title'), t('landing.how2Body')],
                [t('landing.how3Title'), t('landing.how3Body')],
              ].map(([title, body], index) => (
                <Reveal key={title} delay={index * 0.08}>
                  <div className="sales-card-lift rounded-[24px] border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
                    <span className="font-editorial text-[34px] text-[#C5A476]">0{index + 1}</span>
                    <h3 className="mt-4 text-[18px] font-semibold">{title}</h3>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-[#D5E0DA]">{body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <Reveal>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7E50]">{t('landing.intelEyebrow')}</p>
            <h2 className="mt-3 font-editorial text-[36px] leading-tight sm:text-[44px]">{t('landing.intelTitle')}</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-[var(--muted-fg)]">{t('landing.intelBody')}</p>
            <ul className="mt-6 space-y-3 text-[14px]">
              {[t('landing.intel1'), t('landing.intel2'), t('landing.intel3')].map((item) => (
                <li key={item} className="flex gap-2">
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A476]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="relative">
              <div className="sales-float absolute -right-2 -top-4 rounded-2xl border border-[#C5A476]/30 bg-[var(--card)] px-3 py-2 shadow-[var(--shadow-card)]">
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9E7E50]">{t('landing.artifactTwin')}</p>
                <p className="text-[12.5px] font-semibold">{t('landing.artifactTwinValue')}</p>
              </div>
              <div className="rounded-[28px] border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-card)]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--muted-fg)]">Family Twin</p>
                <div className="mt-5 space-y-4">
                  {[
                    ['Reserva da casa', '82%'],
                    ['Prestação confortável', '64%'],
                    ['Folga no fechamento', '71%'],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <div className="flex justify-between text-[13px]">
                        <span>{label}</span>
                        <span className="tabular-nums text-[var(--muted-fg)]">{value}</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--muted)]">
                        <motion.div
                          className="h-full rounded-full bg-[#21483C]"
                          initial={reduce ? { width: value } : { width: 0 }}
                          whileInView={{ width: value }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.9, ease: 'easeOut' }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Reveal>
        </section>

        <section className="border-y border-[var(--border)] bg-[var(--card)]/60">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <Reveal>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7E50]">{t('landing.secureEyebrow')}</p>
              <h2 className="mt-3 font-editorial text-[36px] sm:text-[44px]">{t('landing.secureTitle')}</h2>
            </Reveal>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {[
                [Lock, t('landing.secure1Title'), t('landing.secure1Body')],
                [FileText, t('landing.secure2Title'), t('landing.secure2Body')],
                [ShieldCheck, t('landing.secure3Title'), t('landing.secure3Body')],
              ].map(([Icon, title, body], index) => (
                <Reveal key={String(title)} delay={index * 0.08}>
                  <div className="sales-card-lift rounded-[24px] border border-[var(--border)] bg-[var(--bg)] p-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#21483C]/10 text-[#21483C]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-[16px] font-semibold">{title as string}</h3>
                    <p className="mt-2 text-[13.5px] leading-relaxed text-[var(--muted-fg)]">{body as string}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="planos" className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="sales-orb left-1/2 top-10 h-40 w-40 -translate-x-1/2 bg-[#C5A476]/15" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <Reveal>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7E50]">{t('landing.pricingEyebrow')}</p>
              <h2 className="mt-3 font-editorial text-[36px] sm:text-[46px]">{t('landing.pricingTitle')}</h2>
              <p className="mt-3 max-w-xl text-[15px] text-[var(--muted-fg)]">{t('landing.pricingBody')}</p>
            </Reveal>
            <div className="flex flex-wrap gap-2">
              <div className="flex rounded-xl border border-[var(--border)] bg-[var(--card)] p-1">
                {(['IE', 'BR'] as const).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMarket(id)}
                    className={cn('rounded-lg px-3 py-1.5 text-[12px] font-medium', market === id ? 'bg-[#21483C] text-[#F7F5EF]' : 'text-[var(--muted-fg)]')}
                  >
                    {id === 'IE' ? t('landing.marketIE') : t('landing.marketBR')}
                  </button>
                ))}
              </div>
              <div className="flex rounded-xl border border-[var(--border)] bg-[var(--card)] p-1">
                <button
                  type="button"
                  onClick={() => setAnnual(false)}
                  className={cn('rounded-lg px-3 py-1.5 text-[12px] font-medium', !annual ? 'bg-[#21483C] text-[#F7F5EF]' : 'text-[var(--muted-fg)]')}
                >
                  {t('landing.monthly')}
                </button>
                <button
                  type="button"
                  onClick={() => setAnnual(true)}
                  className={cn('rounded-lg px-3 py-1.5 text-[12px] font-medium', annual ? 'bg-[#21483C] text-[#F7F5EF]' : 'text-[var(--muted-fg)]')}
                >
                  {t('landing.annual')}
                </button>
              </div>
            </div>
          </div>
          <div className="relative mt-10 grid gap-4 lg:grid-cols-3">
            {plans.map((plan, index) => {
              const price = PLAN_PRICES[market][plan.id] * (annual ? 0.8 : 1)
              return (
                <Reveal key={plan.id} delay={index * 0.08}>
                  <article
                    className={cn(
                      'sales-card-lift flex h-full flex-col rounded-[28px] border bg-[var(--card)] p-6',
                      plan.highlight
                        ? 'border-[#C5A476] shadow-[0_18px_50px_-24px_rgba(197,164,118,0.7)] ring-1 ring-[#C5A476]/30'
                        : 'border-[var(--border)]'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-[18px] font-semibold">{plan.name}</h3>
                      {plan.highlight && (
                        <span className="rounded-full bg-[#C5A476]/15 px-2.5 py-1 text-[10.5px] font-semibold text-[#8A6A3B]">
                          {t('landing.popular')}
                        </span>
                      )}
                    </div>
                    <p className="mt-5 text-[36px] font-semibold tracking-[-0.03em] tabular-nums">
                      {formatMoney(price, currency, language)}
                      <span className="ml-1 text-[13px] font-medium text-[var(--muted-fg)]">{t('landing.perMonth')}</span>
                    </p>
                    <ul className="mt-6 flex-1 space-y-2.5 text-[13.5px]">
                      {plan.items.map((item) => (
                        <li key={item} className="flex gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#2C6E58]" />
                          {item}
                        </li>
                      ))}
                    </ul>
                    <Link to="/login?mode=signup" className="mt-6">
                      <Button className="w-full" variant={plan.highlight ? 'primary' : 'outline'}>
                        {t('landing.choose')}
                      </Button>
                    </Link>
                  </article>
                </Reveal>
              )
            })}
          </div>
        </section>

        <section id="faq" className="border-t border-[var(--border)] bg-[var(--card)]/50">
          <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
            <Reveal>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9E7E50]">{t('landing.faqEyebrow')}</p>
              <h2 className="mt-3 font-editorial text-[36px] sm:text-[44px]">{t('landing.faqTitle')}</h2>
            </Reveal>
            <div className="mt-8 divide-y divide-[var(--border)] rounded-[24px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-soft)]">
              {faqs.map((item, index) => {
                const open = openFaq === index
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold"
                      onClick={() => setOpenFaq(open ? -1 : index)}
                    >
                      {item.q}
                      <ChevronDown className={cn('h-4 w-4 shrink-0 transition', open && 'rotate-180')} />
                    </button>
                    {open && <p className="px-5 pb-4 text-[13.5px] leading-relaxed text-[var(--muted-fg)]">{item.a}</p>}
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <Reveal>
            <div className="sales-shine relative overflow-hidden rounded-[32px] bg-nestora-hero px-6 py-14 text-center text-[#F7F5EF] sm:px-12">
              <div className="sales-orb left-10 top-0 h-32 w-32 bg-[#C5A476]/25" />
              <h2 className="relative font-editorial text-[38px] leading-tight sm:text-[50px]">{t('landing.ctaTitle')}</h2>
              <p className="relative mx-auto mt-4 max-w-xl text-[15px] text-[#E7EEEA]">{t('landing.ctaBody')}</p>
              <div className="relative mt-8 flex justify-center">
                <Link to="/login?mode=signup">
                  <Button size="lg" variant="champagne">
                    {t('landing.startFree')}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="relative border-t border-[var(--border)] pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.2fr_0.8fr_0.8fr]">
          <div>
            <NestoraLogo size="sm" showTagline />
            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-[var(--muted-fg)]">{t('landing.footerBlurb')}</p>
          </div>
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-fg)]">{t('landing.footerProduct')}</p>
            <div className="mt-3 flex flex-col gap-2 text-[13px]">
              {nav.map((item) => (
                <a key={item.href} href={item.href}>
                  {item.label}
                </a>
              ))}
            </div>
          </div>
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--muted-fg)]">{t('landing.footerAccount')}</p>
            <div className="mt-3 flex flex-col gap-2 text-[13px]">
              <Link to="/login">{t('landing.signIn')}</Link>
              <Link to="/login?mode=signup">{t('landing.startFree')}</Link>
            </div>
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 text-[12px] text-[var(--muted-fg)] sm:flex-row sm:justify-between sm:px-6">
          <span>{t('landing.rights')}</span>
          <span>{t('landing.footerLegal')}</span>
        </div>
      </footer>
    </div>
  )
}
