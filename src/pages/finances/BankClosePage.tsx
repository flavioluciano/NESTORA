import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ArrowLeftRight, CheckCircle2, Download, Landmark, Sparkles, Upload } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  Input,
  Money,
  PageHeader,
  Select,
} from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { formatDate } from '@/lib/format'
import { BANK_META, DEMO_STATEMENTS } from '@/lib/bankStatement'
import { APP_TODAY, monthlyCashPeriod, startOfWeekMonday } from '@/lib/cashClosing'
import type { BankProvider, StatementLine } from '@/types'

function downloadCsv(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function lineTone(status: StatementLine['status']) {
  if (status === 'matched' || status === 'imported') return 'success'
  if (status === 'transfer') return 'forest'
  if (status === 'waiting_pair') return 'warning'
  if (status === 'ignored') return 'outline'
  return 'champagne'
}

export function BankClosePage() {
  const { t } = useTranslation()
  const {
    settings,
    accounts,
    members,
    transactions,
    bankConnections,
    statementLines,
    importBankStatement,
    loadDemoBankStatement,
    applyBankIntelligence,
    recordHouseholdTransfer,
    ignoreStatementLine,
    deleteStatementLine,
    ensureBankConnections,
  } = useNestoraStore()

  useEffect(() => {
    ensureBankConnections()
  }, [ensureBankConnections, accounts])
  const locale = settings.language
  const confirm = useConfirm()
  const fileRefs = useRef<Record<BankProvider, HTMLInputElement | null>>({ aib: null, boi: null })
  const [periodKind, setPeriodKind] = useState<'weekly' | 'monthly'>('weekly')
  const cashAccounts = accounts.filter((account) => account.currency === 'EUR' && account.type !== 'credit_card')
  const [fromAccountId, setFromAccountId] = useState(cashAccounts[0]?.id || '')
  const [toAccountId, setToAccountId] = useState(cashAccounts[1]?.id || cashAccounts[0]?.id || '')
  const [transferAmount, setTransferAmount] = useState('')
  const [transferDate, setTransferDate] = useState(APP_TODAY)

  const weekStart = startOfWeekMonday(APP_TODAY)
  const range = periodKind === 'monthly'
    ? monthlyCashPeriod(settings.activePeriod)
    : { start: weekStart, end: (() => {
        const date = new Date(`${weekStart}T12:00:00Z`)
        date.setUTCDate(date.getUTCDate() + 6)
        return date.toISOString().slice(0, 10)
      })() }

  const periodLines = useMemo(
    () =>
      (statementLines ?? [])
        .filter((line) => line.date >= range.start && line.date <= range.end)
        .sort((a, b) => (a.date < b.date ? 1 : -1)),
    [statementLines, range.start, range.end]
  )

  const pendingLines = periodLines.filter((line) => line.status === 'unmatched' || line.status === 'waiting_pair' || line.status === 'transfer')
  const aibImported = bankConnections.find((item) => item.provider === 'aib')?.status === 'imported'
  const boiImported = bankConnections.find((item) => item.provider === 'boi')?.status === 'imported'
  const unreconciled = transactions.filter((tx) => tx.date >= range.start && tx.date <= range.end && !tx.reconciled).length

  const handleFile = async (provider: BankProvider, file?: File) => {
    if (!file) return
    const text = await file.text()
    const count = importBankStatement(provider, text, file.name)
    if (count === 0) toast.error(bankConnections.some((item) => item.provider === provider) ? t('finances.statementEmpty') : t('finances.bankNeedsAccount'))
    else toast.success(`${count} ${t('finances.statementImported')}`)
  }

  const applyAssist = async () => {
    const ok = await confirm({ message: t('app.confirmApplyAssist') })
    if (!ok) return
    const result = applyBankIntelligence(range.start, range.end)
    toast.success(
      `${t('finances.assistApplied')}: ${result.matched} ${t('finances.assistMatched')}, ${result.transfers} ${t('finances.assistTransfers')}, ${result.imported} ${t('finances.assistPosted')}`
    )
  }

  const submitTransfer = (e: React.FormEvent) => {
    e.preventDefault()
    const amount = Number(transferAmount)
    if (!amount || amount <= 0) {
      toast.error(t('app.formRequired'))
      return
    }
    if (fromAccountId === toAccountId) {
      toast.error(t('app.sameAccount'))
      return
    }
    recordHouseholdTransfer(fromAccountId, toAccountId, amount, transferDate, members[0]?.id || '')
    toast.success(t('finances.transferRecorded'))
    setTransferAmount('')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.finances')}
        title={t('finances.banksTitle')}
        description={t('finances.banksSub')}
        actions={
          <Link to="/finances/closings">
            <Button size="sm" variant="outline">
              {t('nav.closings')}
            </Button>
          </Link>
        }
      />

      <Card className="border-[#C5A476]/30 bg-[#C5A476]/8 p-5">
        <div className="flex items-start gap-3">
          <Sparkles className="mt-0.5 h-4 w-4 text-[#9E7E50]" />
          <div>
            <p className="text-[13.5px] font-semibold">{t('finances.openBankingLimitTitle')}</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--muted-fg)]">{t('finances.openBankingLimitBody')}</p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {(['aib', 'boi'] as BankProvider[]).map((provider) => {
          const meta = BANK_META[provider]
          const connection = bankConnections.find((item) => item.provider === provider)
          const account = accounts.find((item) => item.id === connection?.accountId)
          return (
            <Card key={provider} className="overflow-hidden">
              <div className="h-1.5 w-full" style={{ backgroundColor: meta.color }} />
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl text-white" style={{ backgroundColor: meta.color }}>
                      <Landmark className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-[15px] font-semibold">{meta.short}</h2>
                      <p className="text-[12px] text-[var(--muted-fg)]">{account?.name || meta.name}</p>
                    </div>
                  </div>
                  <Badge variant={connection?.status === 'imported' ? 'success' : 'warning'}>
                    {connection?.status === 'imported' ? t('finances.statementReady') : t('finances.needsStatement')}
                  </Badge>
                </div>
                <p className="mt-4 text-[22px] font-semibold">
                  <Money amount={account?.balance || 0} currency={account?.currency || 'EUR'} />
                </p>
                <p className="mt-1 text-[11.5px] text-[var(--muted-fg)]">{meta.exportHint}</p>
                {connection?.lastImportedAt && (
                  <p className="mt-2 text-[12px] text-[var(--muted-fg)]">
                    {t('finances.lastStatement')}: {connection.lastSourceLabel} · {formatDate(connection.lastImportedAt, locale, settings.timezone, 'medium')}
                    {connection.lastStatementBalance !== undefined && (
                      <>
                        {' · '}
                        {t('finances.statementBalance')} <Money amount={connection.lastStatementBalance} currency="EUR" />
                      </>
                    )}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <input
                    ref={(node) => {
                      fileRefs.current[provider] = node
                    }}
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(e) => {
                      handleFile(provider, e.target.files?.[0])
                      e.target.value = ''
                    }}
                  />
                  <Button size="sm" onClick={() => fileRefs.current[provider]?.click()}>
                    <Upload className="h-3.5 w-3.5" />
                    {t('finances.importStatement')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const count = loadDemoBankStatement(provider)
                      toast.success(count ? `${count} ${t('finances.statementImported')}` : t('finances.bankNeedsAccount'))
                    }}
                  >
                    {t('finances.loadDemoStatement')}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => downloadCsv(`${provider}-modelo.csv`, DEMO_STATEMENTS[provider])}>
                    <Download className="h-3.5 w-3.5" />
                    {t('finances.downloadSample')}
                  </Button>
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="p-5">
          <h2 className="text-[15px] font-semibold">{t('finances.easyTransfer')}</h2>
          <p className="mt-1 text-[12.5px] text-[var(--muted-fg)]">{t('finances.easyTransferSub')}</p>
          <form onSubmit={submitTransfer} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('finances.transferFrom')}</label>
              <Select value={fromAccountId} onChange={(e) => setFromAccountId(e.target.value)}>
                {accounts.filter((account) => account.currency === 'EUR' && account.type !== 'credit_card').map((account) => (
                  <option key={account.id} value={account.id}>{account.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('finances.transferTo')}</label>
              <Select value={toAccountId} onChange={(e) => setToAccountId(e.target.value)}>
                {accounts.filter((account) => account.currency === 'EUR' && account.type !== 'credit_card').map((account) => (
                  <option key={account.id} value={account.id}>{account.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.amount')}</label>
              <Input type="number" min="0" step="0.01" value={transferAmount} onChange={(e) => setTransferAmount(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.date')}</label>
              <Input type="date" value={transferDate} onChange={(e) => setTransferDate(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit">
                <ArrowLeftRight className="h-4 w-4" />
                {t('finances.recordTransfer')}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold">{t('finances.closeAssist')}</h2>
            <div className="flex gap-1.5">
              {(['weekly', 'monthly'] as const).map((kind) => (
                <button
                  key={kind}
                  onClick={() => setPeriodKind(kind)}
                  className={`rounded-full px-3 py-1 text-[12px] font-medium cursor-pointer ${
                    periodKind === kind ? 'bg-[#21483C] text-[#F7F5EF]' : 'bg-[var(--muted)] text-[var(--muted-fg)]'
                  }`}
                >
                  {kind === 'weekly' ? t('finances.weeklyClosing') : t('finances.monthlyClosing')}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-1 text-[12.5px] text-[var(--muted-fg)]">
            {formatDate(range.start, locale, settings.timezone, 'medium')} – {formatDate(range.end, locale, settings.timezone, 'medium')}
          </p>
          <ul className="mt-4 space-y-2 text-[13px]">
            {[
              [aibImported, t('finances.checkAib')],
              [boiImported, t('finances.checkBoi')],
              [pendingLines.length === 0 && (aibImported || boiImported), t('finances.checkLines')],
              [unreconciled === 0, `${unreconciled} ${t('finances.unreconciledInPeriod')}`],
            ].map(([done, label]) => (
              <li key={String(label)} className="flex items-center gap-2">
                <CheckCircle2 className={`h-4 w-4 ${done ? 'text-[#2C6E58]' : 'text-[var(--muted-fg)]'}`} />
                <span>{label}</span>
              </li>
            ))}
          </ul>
          <Button className="mt-4 w-full" onClick={applyAssist} disabled={!aibImported && !boiImported}>
            <Sparkles className="h-4 w-4" />
            {t('finances.applyAssist')}
          </Button>
        </Card>
      </div>

      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold">{t('finances.statementLines')}</h2>
            <p className="text-[12.5px] text-[var(--muted-fg)]">{t('finances.statementLinesSub')}</p>
          </div>
          <Badge variant="outline">{periodLines.length}</Badge>
        </div>
        {periodLines.length === 0 ? (
          <p className="text-[12.5px] text-[var(--muted-fg)]">{t('finances.noStatementLines')}</p>
        ) : (
          <div className="space-y-2">
            {periodLines.map((line) => {
              const account = accounts.find((item) => item.id === line.accountId)
              return (
                <div key={line.id} className="flex flex-col gap-2 rounded-xl border border-[var(--border)] px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold">{line.description}</p>
                    <p className="text-[11.5px] text-[var(--muted-fg)]">
                      {formatDate(line.date, locale, settings.timezone, 'short')} · {account?.name} · {t(`categories.${line.suggestedCategory}`)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={lineTone(line.status)}>{t(`finances.lineStatus.${line.status}`)}</Badge>
                    <span className={`text-[13.5px] font-semibold tabular-nums ${line.amount > 0 ? 'text-[#2C6E58]' : ''}`}>
                      <Money amount={line.amount} currency="EUR" signed />
                    </span>
                    {line.status === 'unmatched' || line.status === 'waiting_pair' ? (
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={async () => {
                          const ok = await confirm({
                            message: t('app.confirmIgnoreLine'),
                            tone: 'danger',
                          })
                          if (!ok) return
                          ignoreStatementLine(line.id)
                        }}
                      >
                        {t('finances.ignoreLine')}
                      </Button>
                    ) : null}
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={async () => {
                        const ok = await confirm({
                          message: t('app.confirmDeleteNamed', { name: line.description }),
                          confirmLabel: t('app.delete'),
                          tone: 'danger',
                        })
                        if (!ok) return
                        deleteStatementLine(line.id)
                        toast.success(t('app.deletedNamed', { name: line.description }))
                      }}
                    >
                      {t('app.delete')}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>
    </div>
  )
}
