import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Download, RotateCcw, Sparkles } from 'lucide-react'
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, DemoBanner, Input, PageHeader, Select } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { useAuth } from '@/auth/AuthProvider'
import type { BillingMarket, Country, Currency, Language, ThemeMode } from '@/types'

export function SettingsPage({ mode = 'general' }: { mode?: 'general' | 'security' }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { settings, updateSettings, resetDemoData } = useNestoraStore()
  const { configured, user, syncStatus, signOut, isSuperAdmin } = useAuth()
  const confirm = useConfirm()

  const syncLabel =
    syncStatus === 'saving'
      ? t('settings.syncSaving')
      : syncStatus === 'loading'
        ? t('settings.syncLoading')
        : syncStatus === 'error'
          ? t('settings.syncError')
          : t('settings.syncSaved')

  const handleExport = () => {
    const state = useNestoraStore.getState()
    const payload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        family: state.settings.familyName,
        members: state.members.length,
        transactions: state.transactions,
        goals: state.goals,
        assets: state.assets,
      },
      null,
      2
    )
    const blob = new Blob([payload], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'nestora-family-export-demo.json'
    a.click()
    URL.revokeObjectURL(url)
    toast.success(t('settings.exportDone'))
  }

  const notifyLabel = (key: string) => {
    if (key === 'bills') return t('settings.notifyBills')
    if (key === 'documents') return t('settings.notifyDocuments')
    if (key === 'budgets') return t('settings.notifyBudgets')
    if (key === 'intelligence') return t('settings.notifyIntelligence')
    if (key === 'familyEvents') return t('settings.notifyFamilyEvents')
    return key
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.account')}
        title={mode === 'security' ? t('nav.security') : t('settings.title')}
        description={t('settings.subtitle')}
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('/onboarding')}>
            <Sparkles className="h-3.5 w-3.5" />
            {t('nav.onboarding')}
          </Button>
        }
      />

      <DemoBanner text={t('settings.independentNote')} />

      {mode === 'general' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>{t('settings.familySpace')}</CardTitle>
                <CardDescription>{t('settings.familySpaceSub')}</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('settings.familyName')}</label>
                <Input
                  value={settings.familyName}
                  onChange={(e) => updateSettings({ familyName: e.target.value })}
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('settings.language')}</label>
                <Select
                  value={settings.language}
                  onChange={(e) => {
                    updateSettings({ language: e.target.value as Language })
                    toast.success(t('settings.languageUpdated', { value: e.target.value }))
                  }}
                >
                  <option value="pt-BR">Português do Brasil (pt-BR)</option>
                  <option value="en-IE">Irish English (en-IE)</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('settings.primaryCurrency')}</label>
                <Select
                  value={settings.primaryCurrency}
                  onChange={(e) => {
                    updateSettings({ primaryCurrency: e.target.value as Currency })
                    toast.success(t('settings.currencyUpdated', { value: e.target.value }))
                  }}
                >
                  <option value="EUR">Euro (EUR)</option>
                  <option value="BRL">Real Brasileiro (BRL)</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('settings.country')}</label>
                <Select
                  value={settings.country}
                  onChange={(e) => updateSettings({ country: e.target.value as Country })}
                >
                  <option value="IE">{t('settings.countryIE')}</option>
                  <option value="BR">{t('settings.countryBR')}</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('settings.billingMarket')}</label>
                <Select
                  value={settings.billingMarket}
                  onChange={(e) => updateSettings({ billingMarket: e.target.value as BillingMarket })}
                >
                  <option value="IE">{t('settings.billingIE')}</option>
                  <option value="BR">{t('settings.billingBR')}</option>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('settings.timezone')}</label>
                <Select
                  value={settings.timezone}
                  onChange={(e) => updateSettings({ timezone: e.target.value })}
                >
                  <option value="Europe/Dublin">Europe/Dublin (IST/GMT)</option>
                  <option value="America/Sao_Paulo">America/Sao_Paulo (BRT)</option>
                  <option value="Europe/Lisbon">Europe/Lisbon (WET)</option>
                  <option value="UTC">UTC</option>
                </Select>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-5">
            <Card>
              <CardHeader>
                <CardTitle>{t('settings.theme')}</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-3 gap-2">
                {(['light', 'dark', 'system'] as ThemeMode[]).map((modeOpt) => (
                  <button
                    key={modeOpt}
                    onClick={() => updateSettings({ theme: modeOpt })}
                    className={`rounded-xl border py-2.5 text-[13px] font-medium cursor-pointer transition ${
                      settings.theme === modeOpt
                        ? 'border-[#21483C] bg-[#21483C] text-[#F7F5EF] dark:border-[#91AD9C] dark:bg-[#91AD9C] dark:text-[#111614]'
                        : 'border-[var(--border)] hover:bg-[var(--muted)]'
                    }`}
                  >
                    {t(`settings.theme${modeOpt.charAt(0).toUpperCase() + modeOpt.slice(1)}`)}
                  </button>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t('settings.notifications')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5 text-[13px]">
                {Object.entries(settings.notifications).map(([key, enabled]) => (
                  <label key={key} className="flex items-center justify-between cursor-pointer">
                    <span>{notifyLabel(key)}</span>
                    <input
                      type="checkbox"
                      checked={enabled}
                      onChange={(e) =>
                        updateSettings({
                          notifications: { ...settings.notifications, [key]: e.target.checked },
                        })
                      }
                      className="h-4 w-4 accent-[#21483C]"
                    />
                  </label>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t('settings.dataDemo')}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={handleExport}>
                  <Download className="h-3.5 w-3.5" />
                  {t('settings.exportJson')}
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={async () => {
                    const ok = await confirm({
                      message: t('app.resetConfirm'),
                      confirmLabel: t('app.resetDemo'),
                      tone: 'danger',
                    })
                    if (!ok) return
                    resetDemoData()
                    toast.success(t('app.resetDemo'))
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t('app.resetDemo')}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {configured && (
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>{t('settings.cloudTitle')}</CardTitle>
                  <CardDescription>{t('settings.cloudSubtitle')}</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <p className="text-[13px] font-medium text-[var(--fg)]">
                    {t('settings.signedInAs', { email: user?.email || '—' })}
                  </p>
                  <p className="text-[12px] text-[var(--muted-fg)]">{syncLabel}</p>
                  {isSuperAdmin && (
                    <p className="text-[12px] font-medium text-[#21483C] dark:text-[#91AD9C]">
                      {t('settings.superAdminAccess')}
                    </p>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    await signOut()
                    navigate('/login', { replace: true })
                  }}
                >
                  {t('settings.signOut')}
                </Button>
              </CardContent>
            </Card>
          )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[
            { title: t('settings.securityTenantTitle'), desc: t('settings.securityTenantDesc') },
            { title: t('settings.securityCryptoTitle'), desc: t('settings.securityCryptoDesc') },
            { title: t('settings.securityPrivacyTitle'), desc: t('settings.securityPrivacyDesc') },
            { title: t('settings.securityAiTitle'), desc: t('settings.securityAiDesc') },
          ].map((b) => (
            <Card key={b.title} className="p-5">
              <h3 className="text-[15px] font-semibold">{b.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--muted-fg)]">{b.desc}</p>
            </Card>
          ))}
        </div>
        </div>
      )}
    </div>
  )
}
