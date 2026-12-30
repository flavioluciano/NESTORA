import React, { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  CheckCircle2,
  ChevronDown,
  Circle,
  Download,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  Input,
  MemberAvatar,
  Modal,
  ModalActions,
  ModalCancelButton,
  Money,
  PageHeader,
  Select,
  Textarea,
} from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { formatDate } from '@/lib/format'
import { convertCurrency } from '@/lib/currency'
import { APP_TODAY } from '@/lib/cashClosing'
import { occurrenceDates } from '@/lib/recurrence'
import type { BudgetCategoryId, Currency, PaymentStatus, RecurrenceFrequency, RecurrenceType, RecurringExpense, Transaction, TransactionType } from '@/types'

const RECURRENCE_OPTIONS: RecurrenceType[] = ['none', 'weekly', 'biweekly', 'monthly', 'quarterly', 'semiannual', 'annual']
const INSTALLMENT_OPTIONS = ['1', ...Array.from({ length: 47 }, (_, i) => String(i + 2)), 'forever']

export function TransactionsPage({ billsOnly = false }: { billsOnly?: boolean }) {
  const { t } = useTranslation()
  const {
    settings,
    transactions,
    accounts,
    members,
    addTransaction,
    addRecurringExpense,
    recurringExpenses,
    updateRecurringExpense,
    updateRecurringExpenseStatus,
    deleteRecurringExpense,
    deleteTransaction,
    toggleReconciled,
    updateTransaction,
    importDemoCsv,
  } = useNestoraStore()
  const locale = settings.language
  const primary = settings.primaryCurrency
  const confirm = useConfirm()

  const [view, setView] = useState<'table' | 'cards'>('table')
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all')
  const [currencyFilter, setCurrencyFilter] = useState<'all' | Currency>('all')
  const [categoryFilter, setCategoryFilter] = useState<'all' | BudgetCategoryId>('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [recurringOpen, setRecurringOpen] = useState(false)
  const [editingRule, setEditingRule] = useState<RecurringExpense | null>(null)
  const [ruleDesc, setRuleDesc] = useState('')
  const [ruleAmount, setRuleAmount] = useState('')

  // New transaction form
  const [desc, setDesc] = useState('')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<Currency>(primary)
  const [type, setType] = useState<TransactionType>('expense')
  const [category, setCategory] = useState<BudgetCategoryId>('groceries')
  const [accountId, setAccountId] = useState(accounts[0]?.id || '')
  const [toAccountId, setToAccountId] = useState(accounts[1]?.id || '')
  const [memberId, setMemberId] = useState(members[0]?.id || '')
  const [date, setDate] = useState('2026-12-28')
  const [recurrence, setRecurrence] = useState<RecurrenceType>('none')
  const [status, setStatus] = useState<PaymentStatus>('paid')
  const [isShared, setIsShared] = useState(true)
  const [notes, setNotes] = useState('')
  const [installments, setInstallments] = useState('1')

  const filtered = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (billsOnly && !(tx.type === 'expense' && tx.status !== 'paid')) return false
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false
        if (currencyFilter !== 'all' && tx.currency !== currencyFilter) return false
        if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false
        if (search.trim()) {
          const q = search.toLowerCase()
          return (
            tx.description.toLowerCase().includes(q) ||
            t(`categories.${tx.category}`).toLowerCase().includes(q) ||
            (tx.notes || '').toLowerCase().includes(q)
          )
        }
        return true
      })
      .sort((a, b) => {
        if (billsOnly) return a.date < b.date ? -1 : a.date > b.date ? 1 : 0
        return a.date < b.date ? 1 : -1
      })
  }, [transactions, billsOnly, typeFilter, currencyFilter, categoryFilter, search, t])

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, tx) => {
        const val = convertCurrency(tx.amount, tx.currency, primary)
        if (tx.type === 'income') acc.income += val
        if (tx.type === 'expense') acc.expense += val
        return acc
      },
      { income: 0, expense: 0 }
    )
  }, [filtered, primary])

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    const num = Number(amount)
    if (!desc.trim() || !num || num <= 0) {
      toast.error(t('app.formRequired'))
      return
    }
    if (type === 'transfer' && (!toAccountId || toAccountId === accountId)) {
      toast.error(t('app.sameAccount'))
      return
    }
    const forever = installments === 'forever'
    const totalInst = forever ? undefined : Math.max(1, Number(installments) || 1)
    const shouldSchedule = !editingId && type === 'expense' && (recurrence !== 'none' || forever || (totalInst || 1) > 1)
    if (editingId) {
      updateTransaction(editingId, {
        description: desc.trim(),
        amount: num,
        currency,
        type,
        category: type === 'income' ? 'income' : category,
        accountId,
        toAccountId: type === 'transfer' ? toAccountId : undefined,
        date,
        memberId,
        status,
        isShared,
        notes: notes || undefined,
      })
      toast.success(t('app.savedNamed', { name: desc.trim() }))
    } else if (shouldSchedule) {
      addRecurringExpense({
        description: desc.trim(),
        amount: num,
        currency,
        category,
        accountId,
        memberId,
        startDate: date,
        frequency: (recurrence === 'none' ? 'monthly' : recurrence) as RecurrenceFrequency,
        totalInstallments: forever ? undefined : totalInst,
        isShared,
        notes: notes || undefined,
      })
      toast.success(!forever && (totalInst || 1) > 1 ? t('finances.installmentPlanCreated') : t('finances.recurringCreated'))
    } else {
      addTransaction({
        description: desc.trim(),
        amount: num,
        currency,
        type,
        category: type === 'income' ? 'income' : category,
        accountId,
        toAccountId: type === 'transfer' ? toAccountId : undefined,
        date,
        memberId,
        recurrence,
        status,
        isShared,
        notes: notes || undefined,
        reconciled: false,
      })
      toast.success(t('finances.newTransaction'))
    }
    setModalOpen(false)
    setEditingId(null)
    setDesc('')
    setAmount('')
    setNotes('')
    setInstallments('1')
    setRecurrence('none')
    setStatus('paid')
  }

  const openCreate = () => {
    setEditingId(null)
    setDesc('')
    setAmount('')
    setNotes('')
    setInstallments('1')
    setRecurrence('none')
    setStatus('paid')
    setType('expense')
    setModalOpen(true)
  }

  const openEdit = (tx: Transaction) => {
    setEditingId(tx.id)
    setDesc(tx.description)
    setAmount(String(tx.amount))
    setCurrency(tx.currency)
    setType(tx.type)
    setCategory(tx.category)
    setAccountId(tx.accountId)
    setToAccountId(tx.toAccountId || accounts.find((a) => a.id !== tx.accountId)?.id || '')
    setMemberId(tx.memberId)
    setDate(tx.date)
    setRecurrence('none')
    setInstallments('1')
    setStatus(tx.status)
    setIsShared(tx.isShared)
    setNotes(tx.notes || '')
    setModalOpen(true)
  }

  const togglePaid = (tx: Transaction) => {
    const next = tx.status === 'paid' ? 'pending' : 'paid'
    updateTransaction(tx.id, { status: next })
    toast.success(next === 'paid' ? t('app.markedPaid', { name: tx.description }) : t('app.markedUnpaid', { name: tx.description }))
  }

  const handleCsvExport = () => {
    const header = 'Date,Description,Type,Category,Amount,Currency,Status\n'
    const rows = filtered
      .map((tx) => `${tx.date},"${tx.description}",${tx.type},${tx.category},${tx.amount},${tx.currency},${tx.status}`)
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'nestora-transactions.csv'
    a.click()
    URL.revokeObjectURL(url)
    toast.success(t('app.export'))
  }

  const getAccount = (id: string) => accounts.find((a) => a.id === id)
  const getMember = (id: string) => members.find((m) => m.id === id)

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('navGroups.finances')}
        title={billsOnly ? t('nav.bills') : t('nav.transactions')}
        description={billsOnly ? t('finances.billsSub') : t('finances.transactionsSub')}
        actions={
          <>
            {!billsOnly && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    const ok = await confirm({ message: t('app.confirmCsvImport') })
                    if (!ok) return
                    importDemoCsv()
                    toast.success(t('finances.csvImported'))
                  }}
                >
                  <Upload className="h-3.5 w-3.5" />
                  {t('finances.csvImport')}
                </Button>
                <Button variant="outline" size="sm" onClick={handleCsvExport}>
                  <Download className="h-3.5 w-3.5" />
                  {t('app.export')}
                </Button>
              </>
            )}
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-3.5 w-3.5" />
              {t('finances.newTransaction')}
            </Button>
          </>
        }
      />

      {/* Summary strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-[11.5px] text-[var(--muted-fg)]">{t('finances.filteredIncome', { currency: primary })}</p>
          <p className="mt-1 text-[22px] font-semibold text-[#2C6E58] dark:text-[#7CD0B0]">
            <Money amount={totals.income} currency={primary} />
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11.5px] text-[var(--muted-fg)]">{t('finances.filteredExpense', { currency: primary })}</p>
          <p className="mt-1 text-[22px] font-semibold text-[var(--fg)]">
            <Money amount={totals.expense} currency={primary} />
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11.5px] text-[var(--muted-fg)]">{t('finances.filteredBalance', { currency: primary })}</p>
          <p className={`mt-1 text-[22px] font-semibold ${totals.income - totals.expense >= 0 ? 'text-[#2C6E58] dark:text-[#7CD0B0]' : 'text-[#B4433B]'}`}>
            <Money amount={totals.income - totals.expense} currency={primary} signed />
          </p>
        </Card>
      </div>

      {/* Filters & view toggle */}
      <Card className="p-3.5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--muted-fg)]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('app.search') + '...'}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!billsOnly && (
              <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)} className="w-auto">
                <option value="all">{t('app.allTypes')}</option>
                <option value="income">{t('finances.income')}</option>
                <option value="expense">{t('finances.expense')}</option>
                <option value="transfer">{t('finances.transfer')}</option>
              </Select>
            )}
            <Select value={currencyFilter} onChange={(e) => setCurrencyFilter(e.target.value as typeof currencyFilter)} className="w-auto">
              <option value="all">{t('app.allCurrencies')}</option>
              <option value="EUR">EUR (€)</option>
              <option value="BRL">BRL (R$)</option>
            </Select>
            <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)} className="w-auto">
              <option value="all">{t('app.all')} ({t('app.category')})</option>
              {(['housing', 'groceries', 'utilities', 'transportation', 'education', 'healthcare', 'entertainment', 'children', 'shopping', 'travel', 'insurance', 'savings', 'income', 'other'] as BudgetCategoryId[]).map((c) => (
                <option key={c} value={c}>{t(`categories.${c}`)}</option>
              ))}
            </Select>
            <div className="flex rounded-xl border border-[var(--border)] bg-[var(--muted)]/50 p-0.5">
              <button
                onClick={() => setView('table')}
                className={`rounded-lg p-1.5 cursor-pointer ${view === 'table' ? 'bg-[var(--card)] shadow-xs text-[var(--fg)]' : 'text-[var(--muted-fg)]'}`}
                title={t('finances.tableView')}
              >
                <List className="h-4 w-4" />
              </button>
              <button
                onClick={() => setView('cards')}
                className={`rounded-lg p-1.5 cursor-pointer ${view === 'cards' ? 'bg-[var(--card)] shadow-xs text-[var(--fg)]' : 'text-[var(--muted-fg)]'}`}
                title={t('finances.cardView')}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title={t('app.noResults')}
          description={t('finances.emptyTransactions')}
          action={<Button size="sm" onClick={openCreate}>{t('finances.newTransaction')}</Button>}
        />
      ) : view === 'table' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[var(--border)] bg-[var(--muted)]/40 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted-fg)]">
                <tr>
                  <th className="px-4 py-3">{t('app.date')}</th>
                  <th className="px-4 py-3">{t('finances.description')}</th>
                  <th className="hidden px-4 py-3 md:table-cell">{t('app.category')}</th>
                  <th className="hidden px-4 py-3 xl:table-cell">{t('nav.accounts')}</th>
                  <th className="hidden px-4 py-3 2xl:table-cell">{t('app.member')}</th>
                  <th className="px-4 py-3">{t('app.status')}</th>
                  <th className="px-4 py-3 text-right">{t('app.amount')}</th>
                  <th className="px-4 py-3 text-right">{t('app.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filtered.map((tx) => {
                  const acc = getAccount(tx.accountId)
                  const mem = getMember(tx.memberId)
                  return (
                    <tr key={tx.id} className="transition hover:bg-[var(--muted)]/30">
                      <td className="px-4 py-3 whitespace-nowrap text-[var(--muted-fg)] tabular-nums">
                        {formatDate(tx.date, locale, settings.timezone, 'short')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[var(--fg)]">{tx.description}</div>
                        <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                          {tx.installment && (
                            <span className="text-[10.5px] text-[var(--muted-fg)]">
                              {tx.installment.current}/{tx.installment.total}x
                            </span>
                          )}
                          {tx.recurrence !== 'none' && (
                            <Badge variant="outline">{t(`recurrence.${tx.recurrence}`)}</Badge>
                          )}
                          {tx.recurringExpenseId && (
                            <span className="text-[10.5px] text-[var(--muted-fg)]">{t('finances.autoPosted')}</span>
                          )}
                          {tx.isShared && <span className="text-[10.5px] text-[#9E7E50]">{t('finances.shared')}</span>}
                        </div>
                      </td>
                      <td className="hidden px-4 py-3 whitespace-nowrap md:table-cell">
                        <Badge variant="default">{t(`categories.${tx.category}`)}</Badge>
                      </td>
                      <td className="hidden px-4 py-3 whitespace-nowrap text-[var(--muted-fg)] xl:table-cell">
                        {acc?.name || '—'}
                      </td>
                      <td className="hidden px-4 py-3 whitespace-nowrap 2xl:table-cell">
                        {mem && (
                          <div className="flex items-center gap-2">
                            <MemberAvatar initials={mem.initials} color={mem.avatarColor} size="xs" />
                            <span className="text-[12.5px]">{mem.nickname}</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          onClick={() => togglePaid(tx)}
                          className="cursor-pointer"
                          title={tx.status === 'paid' ? t('status.pending') : t('finances.markPaid')}
                          aria-label={tx.status === 'paid' ? t('status.pending') : t('finances.markPaid')}
                        >
                          <Badge
                            variant={
                              tx.status === 'paid'
                                ? 'success'
                                : tx.status === 'overdue'
                                  ? 'danger'
                                  : tx.status === 'scheduled'
                                    ? 'sage'
                                    : 'warning'
                            }
                          >
                            {t(`status.${tx.status}`)}
                          </Badge>
                        </button>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right font-semibold tabular-nums">
                        <div className={tx.type === 'income' ? 'text-[#2C6E58] dark:text-[#7CD0B0]' : ''}>
                          {tx.type === 'income' ? '+' : tx.type === 'expense' ? '−' : ''}
                          <Money amount={tx.amount} currency={tx.currency} />
                        </div>
                        {tx.currency !== primary && (
                          <div className="text-[10.5px] font-normal text-[var(--muted-fg)]">
                            ≈ <Money amount={tx.amount} currency={tx.currency} convert />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            onClick={() => openEdit(tx)}
                            aria-label={t('app.edit')}
                            title={t('app.edit')}
                            className="rounded-lg p-1.5 text-[var(--muted-fg)] hover:bg-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => toggleReconciled(tx.id)}
                            title={tx.reconciled ? t('finances.reconciled') : t('finances.unreconciled')}
                            className="rounded-lg p-1.5 hover:bg-[var(--muted)] cursor-pointer"
                          >
                            {tx.reconciled ? (
                              <CheckCircle2 className="h-4 w-4 text-[#2C6E58]" />
                            ) : (
                              <Circle className="h-4 w-4 text-[var(--muted-fg)]" />
                            )}
                          </button>
                          <button
                            onClick={async () => {
                              const ok = await confirm({
                                message: t('app.confirmDeleteNamed', { name: tx.description }),
                                confirmLabel: t('app.delete'),
                                tone: 'danger',
                              })
                              if (!ok) return
                              deleteTransaction(tx.id)
                              toast.success(t('app.deletedNamed', { name: tx.description }))
                            }}
                            aria-label={t('app.delete')}
                            title={t('app.delete')}
                            className="rounded-lg p-1.5 text-[var(--muted-fg)] hover:bg-[#B4433B]/10 hover:text-[#B4433B] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tx) => {
            const mem = getMember(tx.memberId)
            return (
              <Card key={tx.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Badge variant="default">{t(`categories.${tx.category}`)}</Badge>
                    <p className="mt-2 font-semibold text-[14px] truncate">{tx.description}</p>
                    <p className="text-[11.5px] text-[var(--muted-fg)]">
                      {formatDate(tx.date, locale, settings.timezone, 'medium')} · {tx.currency}
                      {tx.installment ? ` · ${tx.installment.current}/${tx.installment.total}x` : ''}
                    </p>
                  </div>
                  <span className={`font-semibold text-[15px] tabular-nums shrink-0 ${tx.type === 'income' ? 'text-[#2C6E58] dark:text-[#7CD0B0]' : ''}`}>
                    {tx.type === 'income' ? '+' : tx.type === 'expense' ? '−' : ''}
                    <Money amount={tx.amount} currency={tx.currency} />
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-3">
                  <div className="flex items-center gap-2">
                    {mem && <MemberAvatar initials={mem.initials} color={mem.avatarColor} size="xs" />}
                    <span className="text-[11.5px] text-[var(--muted-fg)]">{mem?.nickname}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => togglePaid(tx)} className="cursor-pointer" aria-label={tx.status === 'paid' ? t('status.pending') : t('finances.markPaid')}>
                      <Badge variant={tx.status === 'paid' ? 'success' : 'warning'}>
                        {t(`status.${tx.status}`)}
                      </Badge>
                    </button>
                    <button
                      onClick={() => openEdit(tx)}
                      aria-label={t('app.edit')}
                      title={t('app.edit')}
                      className="rounded-lg p-1.5 text-[var(--muted-fg)] hover:bg-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => toggleReconciled(tx.id)}
                      title={tx.reconciled ? t('finances.reconciled') : t('finances.unreconciled')}
                      className="rounded-lg p-1.5 hover:bg-[var(--muted)] cursor-pointer"
                    >
                      {tx.reconciled ? (
                        <CheckCircle2 className="h-4 w-4 text-[#2C6E58]" />
                      ) : (
                        <Circle className="h-4 w-4 text-[var(--muted-fg)]" />
                      )}
                    </button>
                    <button
                      onClick={async () => {
                        const ok = await confirm({
                          message: t('app.confirmDeleteNamed', { name: tx.description }),
                          confirmLabel: t('app.delete'),
                          tone: 'danger',
                        })
                        if (!ok) return
                        deleteTransaction(tx.id)
                        toast.success(t('app.deletedNamed', { name: tx.description }))
                      }}
                      aria-label={t('app.delete')}
                      title={t('app.delete')}
                      className="rounded-lg p-1.5 text-[var(--muted-fg)] hover:bg-[#B4433B]/10 hover:text-[#B4433B] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {!billsOnly && (
        <Card className="p-5">
          <button
            type="button"
            onClick={() => setRecurringOpen((open) => !open)}
            className="flex w-full items-center justify-between gap-3 text-left cursor-pointer"
            aria-expanded={recurringOpen}
          >
            <div>
              <h2 className="text-[15px] font-semibold">{t('finances.recurringTitle')}</h2>
              <p className="mt-0.5 text-[12.5px] text-[var(--muted-fg)]">{t('finances.recurringSub')}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--muted-fg)]">
              {recurringOpen ? t('finances.hideRecurring') : t('finances.manageRecurring')}
              <ChevronDown className={`h-4 w-4 transition ${recurringOpen ? 'rotate-180' : ''}`} />
            </span>
          </button>
          {recurringOpen && (
            <div className="mt-4">
              {(recurringExpenses ?? []).length === 0 ? (
                <p className="text-[12.5px] text-[var(--muted-fg)]">{t('finances.noRecurring')}</p>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {(recurringExpenses ?? []).map((rule) => {
                    const dates = occurrenceDates(rule)
                    const upcoming = dates.find((d) => d >= APP_TODAY)
                    const planLabel = rule.totalInstallments
                      ? `${rule.totalInstallments}x`
                      : t('finances.installmentsForever')
                    return (
                      <div key={rule.id} className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border)] px-3.5 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] font-semibold">{rule.description}</p>
                          <p className="mt-0.5 text-[11.5px] text-[var(--muted-fg)]">
                            {t(`recurrence.${rule.frequency}`)} · {planLabel} · {t('finances.startDate')} {formatDate(rule.startDate, locale, settings.timezone, 'short')}
                          </p>
                          <p className="text-[11.5px] text-[var(--muted-fg)]">
                            {upcoming
                              ? `${t('finances.nextOccurrence')}: ${formatDate(upcoming, locale, settings.timezone, 'short')}`
                              : t('finances.planCompleted')}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span className="text-[13.5px] font-semibold tabular-nums">
                            <Money amount={rule.amount} currency={rule.currency} />
                          </span>
                          <Badge variant={rule.status === 'active' ? 'success' : 'default'}>{t(`status.${rule.status}`)}</Badge>
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => {
                              setEditingRule(rule)
                              setRuleDesc(rule.description)
                              setRuleAmount(String(rule.amount))
                            }}
                          >
                            {t('app.edit')}
                          </Button>
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={async () => {
                              const pausing = rule.status !== 'paused'
                              const ok = await confirm({
                                message: pausing
                                  ? t('app.confirmPauseNamed', { name: rule.description })
                                  : t('app.confirmResumeNamed', { name: rule.description }),
                              })
                              if (!ok) return
                              updateRecurringExpenseStatus(rule.id, pausing ? 'paused' : 'active')
                            }}
                          >
                            {rule.status === 'paused' ? t('finances.resumeRecurring') : t('finances.pauseRecurring')}
                          </Button>
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={async () => {
                              const ok = await confirm({
                                message: t('app.confirmDeleteRecurring', { name: rule.description }),
                                confirmLabel: t('app.delete'),
                                tone: 'danger',
                              })
                              if (!ok) return
                              deleteRecurringExpense(rule.id)
                              toast.success(t('app.deletedNamed', { name: rule.description }))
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
            </div>
          )}
        </Card>
      )}

      <Modal open={Boolean(editingRule)} onClose={() => setEditingRule(null)} title={t('app.edit')}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!editingRule || !ruleDesc.trim() || !Number(ruleAmount)) return
            updateRecurringExpense(editingRule.id, { description: ruleDesc.trim(), amount: Number(ruleAmount) })
            toast.success(t('app.savedNamed', { name: ruleDesc.trim() }))
            setEditingRule(null)
          }}
        >
          <Input value={ruleDesc} onChange={(e) => setRuleDesc(e.target.value)} required />
          <Input type="number" step="0.01" value={ruleAmount} onChange={(e) => setRuleAmount(e.target.value)} required />
          <ModalActions>
            <ModalCancelButton />
            <Button type="submit">{t('app.save')}</Button>
          </ModalActions>
        </form>
      </Modal>

      {/* New Transaction Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditingId(null)
        }}
        title={editingId ? t('finances.editTransaction') : t('finances.newTransaction')}
        subtitle={t('finances.transactionModalSub')}
      >
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div className="grid grid-cols-3 gap-2">
            {(['expense', 'income', 'transfer'] as TransactionType[]).map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => setType(tp)}
                className={`rounded-xl border py-2 text-[12.5px] font-medium cursor-pointer ${
                  type === tp
                    ? 'border-[#21483C] bg-[#21483C]/10 text-[#21483C] dark:border-[#91AD9C] dark:text-[#CBE0D2]'
                    : 'border-[var(--border)] text-[var(--muted-fg)]'
                }`}
              >
                {t(`finances.${tp}`)}
              </button>
            ))}
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('finances.description')}</label>
            <Input value={desc} onChange={(e) => setDesc(e.target.value)} required placeholder={t('finances.transactionPlaceholder')} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.amount')}</label>
              <Input type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.currency')}</label>
              <Select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
                <option value="EUR">EUR (€)</option>
                <option value="BRL">BRL (R$)</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.category')}</label>
              <Select value={category} onChange={(e) => setCategory(e.target.value as BudgetCategoryId)}>
                {(['groceries', 'housing', 'utilities', 'transportation', 'education', 'healthcare', 'entertainment', 'children', 'shopping', 'travel', 'insurance', 'savings', 'other'] as BudgetCategoryId[]).map((c) => (
                  <option key={c} value={c}>{t(`categories.${c}`)}</option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">
                {type === 'expense' && (recurrence !== 'none' || installments !== '1') ? t('finances.startDate') : t('app.date')}
              </label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('nav.accounts')}</label>
              <Select value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>
                ))}
              </Select>
            </div>
            {type === 'transfer' ? (
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('finances.destinationAccount')}</label>
                <Select value={toAccountId} onChange={(e) => setToAccountId(e.target.value)}>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>
                  ))}
                </Select>
              </div>
            ) : (
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.member')}</label>
                <Select value={memberId} onChange={(e) => setMemberId(e.target.value)}>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </Select>
              </div>
            )}
          </div>
          <div className={`grid gap-3 ${type === 'expense' && !editingId ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.status')}</label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as PaymentStatus)}>
                <option value="paid">{t('status.paid')}</option>
                <option value="pending">{t('status.pending')}</option>
                <option value="scheduled">{t('status.scheduled')}</option>
              </Select>
            </div>
            {!editingId && (
              <>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('finances.recurrenceLabel')}</label>
                  <Select
                    value={recurrence}
                    onChange={(e) => {
                      const next = e.target.value as RecurrenceType
                      setRecurrence(next)
                      if (next !== 'none' && installments === '1') setInstallments('forever')
                    }}
                  >
                    {RECURRENCE_OPTIONS.map((option) => (
                      <option key={option} value={option}>{t(`recurrence.${option}`)}</option>
                    ))}
                  </Select>
                  {type === 'expense' && recurrence !== 'none' && (
                    <p className="mt-1 text-[11px] text-[var(--muted-fg)]">{t('finances.recurringSub')}</p>
                  )}
                </div>
                {type === 'expense' && (
                  <div>
                    <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('finances.installments')}</label>
                    <Select
                      value={installments}
                      onChange={(e) => {
                        const next = e.target.value
                        setInstallments(next)
                        if (next !== '1' && recurrence === 'none') setRecurrence('monthly')
                        if (next === '1' && recurrence !== 'none') setRecurrence('none')
                      }}
                    >
                      {INSTALLMENT_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option === 'forever' ? t('finances.installmentsForever') : `${option}x`}
                        </option>
                      ))}
                    </Select>
                    {installments !== '1' && (
                      <p className="mt-1 text-[11px] text-[var(--muted-fg)]">{t('finances.installmentsHint')}</p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
          <label className="flex items-center gap-2 text-[12.5px] cursor-pointer">
            <input type="checkbox" checked={isShared} onChange={(e) => setIsShared(e.target.checked)} className="h-4 w-4 accent-[#21483C]" />
            {t('finances.sharedExpense')}
          </label>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('app.notes')} />
          <ModalActions>
            <ModalCancelButton />
            <Button type="submit">{t('app.save')}</Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  )
}
