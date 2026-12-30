import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check, FileCheck2, Sparkles } from 'lucide-react'
import { NestoraLogo } from '@/components/brand/NestoraLogo'
import { Button, Input, Select } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import type { Country, Currency, Language } from '@/types'

const TOTAL_STEPS = 10

export function OnboardingPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { settings, updateSettings, members, addMember, addAccount } = useNestoraStore()
  const [step, setStep] = useState(0)

  const [familyName, setFamilyName] = useState(settings.familyName)
  const [language, setLanguage] = useState<Language>(settings.language || 'pt-BR')
  const [country, setCountry] = useState<Country>(settings.country || 'IE')
  const [currency, setCurrency] = useState<Currency>(settings.primaryCurrency || 'EUR')
  const [newMemberName, setNewMemberName] = useState('')
  const [selectedGoals, setSelectedGoals] = useState<string[]>(['emergency', 'home', 'holiday'])
  const [accName, setAccName] = useState('Conta Conjunta Principal')
  const [accBalance, setAccBalance] = useState('5000')
  const [docSimulated, setDocSimulated] = useState(false)

  const finish = () => {
    updateSettings({
      familyName: familyName.trim() || 'Família',
      language,
      country,
      billingMarket: country,
      primaryCurrency: currency,
      timezone: country === 'IE' ? 'Europe/Dublin' : 'America/Sao_Paulo',
      onboardingCompleted: true,
    })
    navigate('/')
  }

  const toggleGoal = (g: string) =>
    setSelectedGoals((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : [...prev, g]))

  const next = () => {
    if (step === 2) updateSettings({ language })
    if (step === 4) updateSettings({ primaryCurrency: currency })
    if (step < TOTAL_STEPS - 1) setStep((s) => s + 1)
    else finish()
  }

  const prev = () => setStep((s) => Math.max(0, s - 1))

  return (
    <div className="min-h-dvh bg-[var(--bg)] flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      {/* Top minimal bar */}
      <header className="flex items-center justify-between px-6 py-5 max-w-5xl w-full mx-auto">
        <NestoraLogo size="md" showTagline />
        <button
          onClick={finish}
          className="text-[12.5px] font-medium text-[var(--muted-fg)] hover:text-[var(--fg)] cursor-pointer"
        >
          {t('app.skip')}
        </button>
      </header>

      {/* Progress dots */}
      <div className="max-w-xl w-full mx-auto px-6 mb-6">
        <div className="flex items-center gap-1.5">
          {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
            <div
              key={idx}
              className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                idx <= step ? 'bg-[#21483C] dark:bg-[#91AD9C]' : 'bg-[var(--border)]'
              }`}
            />
          ))}
        </div>
        <p className="mt-2 text-right text-[11px] font-medium text-[var(--muted-fg)] tabular-nums">
          {step + 1} / {TOTAL_STEPS}
        </p>
      </div>

      {/* Main card */}
      <div className="flex-1 flex items-center justify-center px-4 pb-12">
        <div className="w-full max-w-xl rounded-3xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-[var(--shadow-card)]">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.2 }}
              className="min-h-[260px] flex flex-col justify-between"
            >
              {step === 0 && (
                <div className="text-center py-6">
                  <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#21483C] text-[#C5A476] shadow-md">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <h1 className="font-editorial text-[36px] font-semibold leading-tight text-[var(--fg)]">
                    {t('onboarding.welcomeTitle')}
                  </h1>
                  <p className="mx-auto mt-3 max-w-md text-[14px] leading-relaxed text-[var(--muted-fg)]">
                    {t('onboarding.welcomeSub')}
                  </p>
                </div>
              )}

              {step === 1 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C5A476]">
                    Passo 2 · {t('onboarding.workspaceStep')}
                  </p>
                  <h2 className="mt-1.5 text-[24px] font-semibold tracking-[-0.02em]">
                    Como se chama sua família?
                  </h2>
                  <p className="mt-1 text-[13px] text-[var(--muted-fg)]">
                    Esse nome aparece no topo do seu espaço familiar.
                  </p>
                  <div className="mt-6">
                    <Input
                      value={familyName}
                      onChange={(e) => setFamilyName(e.target.value)}
                      className="h-12 text-[15px]"
                      placeholder="Ex: Família Silva"
                    />
                  </div>
                </div>
              )}

              {step === 2 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C5A476]">
                    Passo 3 · {t('onboarding.languageStep')}
                  </p>
                  <h2 className="mt-1.5 text-[24px] font-semibold">Escolha o idioma da interface</h2>
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      { id: 'pt-BR' as Language, flag: '🇧🇷', label: 'Português (Brasil)', sub: 'Padrão Nestora' },
                      { id: 'en-IE' as Language, flag: '🇮🇪', label: 'English (Ireland)', sub: 'en-IE locale' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setLanguage(opt.id)
                          updateSettings({ language: opt.id })
                        }}
                        className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition cursor-pointer ${
                          language === opt.id
                            ? 'border-[#21483C] bg-[#21483C]/8 dark:border-[#91AD9C]'
                            : 'border-[var(--border)] hover:bg-[var(--muted)]'
                        }`}
                      >
                        <span className="text-[24px]">{opt.flag}</span>
                        <div>
                          <p className="text-[14px] font-semibold">{opt.label}</p>
                          <p className="text-[11.5px] text-[var(--muted-fg)]">{opt.sub}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C5A476]">
                    Passo 4 · {t('onboarding.countryStep')}
                  </p>
                  <h2 className="mt-1.5 text-[24px] font-semibold">Onde sua família reside?</h2>
                  <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      { id: 'IE' as Country, flag: '🇮🇪', label: 'Ireland', sub: 'Europe/Dublin · €6.99+ plans' },
                      { id: 'BR' as Country, flag: '🇧🇷', label: 'Brasil', sub: 'America/Sao_Paulo · R$29,90+ planos' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCountry(opt.id)}
                        className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition cursor-pointer ${
                          country === opt.id
                            ? 'border-[#21483C] bg-[#21483C]/8 dark:border-[#91AD9C]'
                            : 'border-[var(--border)] hover:bg-[var(--muted)]'
                        }`}
                      >
                        <span className="text-[24px]">{opt.flag}</span>
                        <div>
                          <p className="text-[14px] font-semibold">{opt.label}</p>
                          <p className="text-[11.5px] text-[var(--muted-fg)]">{opt.sub}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C5A476]">
                    Passo 5 · {t('onboarding.currencyStep')}
                  </p>
                  <h2 className="mt-1.5 text-[24px] font-semibold">Moeda principal de relatório</h2>
                  <p className="mt-1 text-[13px] text-[var(--muted-fg)]">
                    Totalmente independente do idioma e do país. Contas em EUR e BRL continuam preservadas.
                  </p>
                  <div className="mt-6 grid grid-cols-2 gap-3">
                    {[
                      { id: 'EUR' as Currency, sym: '€', label: 'Euro (EUR)' },
                      { id: 'BRL' as Currency, sym: 'R$', label: 'Real Brasileiro (BRL)' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCurrency(opt.id)}
                        className={`rounded-2xl border p-5 text-left transition cursor-pointer ${
                          currency === opt.id
                            ? 'border-[#21483C] bg-[#21483C]/8 dark:border-[#91AD9C]'
                            : 'border-[var(--border)] hover:bg-[var(--muted)]'
                        }`}
                      >
                        <p className="text-[26px] font-semibold text-[#21483C] dark:text-[#91AD9C]">{opt.sym}</p>
                        <p className="mt-1 text-[13.5px] font-semibold">{opt.label}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 5 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C5A476]">
                    Passo 6 · {t('onboarding.membersStep')}
                  </p>
                  <h2 className="mt-1.5 text-[24px] font-semibold">Quem faz parte da família?</h2>
                  <div className="mt-4 space-y-2">
                    {members.map((m) => (
                      <div key={m.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] px-3.5 py-2.5 text-[13px]">
                        <span className="font-medium">{m.name}</span>
                        <span className="text-[11.5px] text-[var(--muted-fg)]">{t(`roles.${m.role}`)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Input
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      placeholder="Adicionar outro membro (opcional)"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        if (!newMemberName.trim()) return
                        const parts = newMemberName.trim().split(' ')
                        const initials = ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'NM'
                        addMember({
                          name: newMemberName.trim(),
                          nickname: parts[0],
                          role: 'adult',
                          relationship: 'family',
                          birthday: '1995-01-01',
                          avatarColor: '#6B8A7A',
                          initials,
                          permissions: {
                            viewFinances: true,
                            editFinances: false,
                            viewDocuments: true,
                            uploadDocuments: true,
                            viewEmergency: true,
                            manageMembers: false,
                          },
                        })
                        setNewMemberName('')
                      }}
                    >
                      +
                    </Button>
                  </div>
                </div>
              )}

              {step === 6 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C5A476]">
                    Passo 7 · {t('onboarding.goalsStep')}
                  </p>
                  <h2 className="mt-1.5 text-[24px] font-semibold">Quais prioridades importam mais agora?</h2>
                  <div className="mt-5 grid grid-cols-2 gap-2.5">
                    {[
                      { id: 'emergency', label: 'Reserva de emergência' },
                      { id: 'home', label: 'Casa própria' },
                      { id: 'education', label: 'Educação dos filhos' },
                      { id: 'holiday', label: 'Férias em família' },
                      { id: 'debt_free', label: 'Quitar dívidas' },
                      { id: 'retirement', label: 'Independência financeira' },
                    ].map((g) => {
                      const active = selectedGoals.includes(g.id)
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => toggleGoal(g.id)}
                          className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-[13px] font-medium transition cursor-pointer ${
                            active
                              ? 'border-[#21483C] bg-[#21483C]/10 text-[#21483C] dark:border-[#91AD9C] dark:text-[#CBE0D2]'
                              : 'border-[var(--border)] text-[var(--muted-fg)]'
                          }`}
                        >
                          <span>{g.label}</span>
                          {active && <Check className="h-4 w-4" />}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {step === 7 && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C5A476]">
                    Passo 8 · {t('onboarding.accountStep')}
                  </p>
                  <h2 className="mt-1.5 text-[24px] font-semibold">Primeira conta financeira</h2>
                  <p className="mt-1 text-[13px] text-[var(--muted-fg)]">
                    As contas demonstrativas já estão carregadas. Você pode adicionar mais uma conta aqui.
                  </p>
                  <div className="mt-5 space-y-3">
                    <Input value={accName} onChange={(e) => setAccName(e.target.value)} placeholder="Nome da conta" />
                    <div className="grid grid-cols-2 gap-3">
                      <Input type="number" value={accBalance} onChange={(e) => setAccBalance(e.target.value)} placeholder="Saldo inicial" />
                      <Select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
                        <option value="EUR">EUR</option>
                        <option value="BRL">BRL</option>
                      </Select>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        if (!accName.trim()) return
                        addAccount({
                          name: accName.trim(),
                          institution: 'Custom Bank',
                          type: 'checking',
                          currency,
                          balance: Number(accBalance) || 0,
                          ownerId: members[0]?.id || '',
                          lastFour: '1001',
                          color: '#21483C',
                          isShared: true,
                        })
                        next()
                      }}
                    >
                      Adicionar e continuar
                    </Button>
                  </div>
                </div>
              )}

              {step === 8 && (
                <div className="text-center py-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C5A476]">
                    Passo 9 · {t('onboarding.docStep')}
                  </p>
                  <h2 className="mt-1.5 text-[24px] font-semibold">Experimente o Cofre Inteligente</h2>
                  <p className="mt-1.5 text-[13px] text-[var(--muted-fg)]">
                    Simule como o Nestora lê contratos e sugere transações e lembretes.
                  </p>
                  <div className="mt-6 rounded-2xl border border-dashed border-[var(--input)] bg-[var(--muted)]/50 p-6">
                    <FileCheck2 className="mx-auto h-8 w-8 text-[#21483C] dark:text-[#91AD9C]" />
                    <p className="mt-2 text-[13px] font-medium">
                      {docSimulated
                        ? 'Contrato RTB analisado — 96% confiança (simulado)'
                        : 'lease_dun_laoghaire_2026.pdf'}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      onClick={() => setDocSimulated(true)}
                    >
                      {docSimulated ? '✓ Análise demonstrativa concluída' : 'Simular extração IA'}
                    </Button>
                  </div>
                </div>
              )}

              {step === 9 && (
                <div className="text-center py-6">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#2C6E58]/15 text-[#2C6E58] dark:text-[#7CD0B0]">
                    <Check className="h-7 w-7" />
                  </div>
                  <h2 className="font-editorial text-[34px] font-semibold">
                    {familyName} está pronta.
                  </h2>
                  <p className="mx-auto mt-2 max-w-md text-[13.5px] text-[var(--muted-fg)]">
                    Idioma: <strong>{language}</strong> · Moeda: <strong>{currency}</strong> · País: <strong>{country}</strong>. Você pode alterar qualquer preferência em Configurações a qualquer momento.
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Footer controls */}
          <div className="mt-8 flex items-center justify-between border-t border-[var(--border)] pt-5">
            <Button variant="ghost" onClick={prev} disabled={step === 0}>
              <ArrowLeft className="h-4 w-4" />
              {t('app.back')}
            </Button>
            <Button onClick={next}>
              {step === TOTAL_STEPS - 1 ? t('app.finish') : t('app.next')}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
