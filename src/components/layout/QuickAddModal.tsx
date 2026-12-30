import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ArrowLeftRight, CheckSquare, Inbox, ShoppingCart } from 'lucide-react'
import { Button, Input, Modal, ModalActions, ModalCancelButton, Select, Textarea } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import type { BudgetCategoryId, Currency, RecurrenceFrequency, RecurrenceType, TransactionType } from '@/types'

const RECURRENCE_OPTIONS: RecurrenceType[] = ['none', 'weekly', 'biweekly', 'monthly', 'quarterly', 'semiannual', 'annual']
const INSTALLMENT_OPTIONS = ['1', ...Array.from({ length: 47 }, (_, i) => String(i + 2)), 'forever']

type QuickTab = 'tx' | 'inbox' | 'task' | 'shopping'

export function QuickAddModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const { accounts, members, settings, addTransaction, addRecurringExpense, addInboxItem, addTask, addShoppingItem } =
    useNestoraStore()
  const [tab, setTab] = useState<QuickTab>('tx')

  // Transaction state
  const [txType, setTxType] = useState<TransactionType>('expense')
  const [txDesc, setTxDesc] = useState('')
  const [txAmount, setTxAmount] = useState('')
  const [txCurrency, setTxCurrency] = useState<Currency>(settings.primaryCurrency)
  const [txCategory, setTxCategory] = useState<BudgetCategoryId>('groceries')
  const [txAccount, setTxAccount] = useState(accounts[0]?.id || '')
  const [txToAccount, setTxToAccount] = useState(accounts[1]?.id || '')
  const [txMember, setTxMember] = useState(members[0]?.id || '')
  const [txDate, setTxDate] = useState('2026-12-28')
  const [txRecurrence, setTxRecurrence] = useState<RecurrenceType>('none')
  const [txInstallments, setTxInstallments] = useState('1')

  // Inbox state
  const [inbTitle, setInbTitle] = useState('')
  const [inbKind, setInbKind] = useState<'receipt' | 'document' | 'note' | 'expense' | 'task' | 'contract' | 'reminder'>('receipt')
  const [inbNotes, setInbNotes] = useState('')

  // Task state
  const [taskTitle, setTaskTitle] = useState('')
  const [taskAssignee, setTaskAssignee] = useState(members[0]?.id || '')
  const [taskDue, setTaskDue] = useState('2027-01-05')

  // Shopping state
  const [shopName, setShopName] = useState('')
  const [shopQty, setShopQty] = useState('1 un')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (tab === 'tx') {
      const value = Number(txAmount)
      if (!txDesc.trim() || !value || value <= 0) {
        toast.error(t('app.formRequired'))
        return
      }
      if (txType === 'transfer' && (!txToAccount || txToAccount === txAccount)) {
        toast.error(t('app.sameAccount'))
        return
      }
      const forever = txInstallments === 'forever'
      const totalInst = forever ? undefined : Math.max(1, Number(txInstallments) || 1)
      if (txType === 'expense' && (txRecurrence !== 'none' || forever || (totalInst || 1) > 1)) {
        addRecurringExpense({
          description: txDesc.trim(),
          amount: value,
          currency: txCurrency,
          category: txCategory,
          accountId: txAccount,
          memberId: txMember,
          startDate: txDate,
          frequency: (txRecurrence === 'none' ? 'monthly' : txRecurrence) as RecurrenceFrequency,
          totalInstallments: forever ? undefined : totalInst,
          isShared: true,
        })
        toast.success(!forever && (totalInst || 1) > 1 ? t('finances.installmentPlanCreated') : t('finances.recurringCreated'))
      } else {
        addTransaction({
          description: txDesc.trim(),
          amount: value,
          currency: txCurrency,
          type: txType,
          category: txType === 'income' ? 'income' : txCategory,
          accountId: txAccount,
          toAccountId: txType === 'transfer' ? txToAccount : undefined,
          date: txDate,
          memberId: txMember,
          recurrence: 'none',
          status: 'paid',
          isShared: true,
          reconciled: false,
        })
        toast.success(t('finances.newTransaction') + ' — ' + txDesc.trim())
      }
      setTxDesc('')
      setTxAmount('')
      setTxRecurrence('none')
      setTxInstallments('1')
    } else if (tab === 'inbox') {
      if (!inbTitle.trim()) return
      addInboxItem({
        title: inbTitle.trim(),
        kind: inbKind,
        createdAt: new Date().toISOString(),
        suggestedDestination:
          inbKind === 'receipt' || inbKind === 'expense'
            ? t('nav.transactions')
            : inbKind === 'document' || inbKind === 'contract'
              ? t('nav.docIntelligence')
              : t('nav.tasks'),
        status: 'pending',
        notes: inbNotes || undefined,
      })
      toast.success(t('nav.inbox') + ' — ' + inbTitle.trim())
      setInbTitle('')
      setInbNotes('')
    } else if (tab === 'task') {
      if (!taskTitle.trim()) return
      addTask({
        title: taskTitle.trim(),
        assigneeId: taskAssignee,
        dueDate: taskDue,
        priority: 'medium',
        status: 'todo',
        category: 'Família',
      })
      toast.success(t('nav.tasks') + ' — ' + taskTitle.trim())
      setTaskTitle('')
    } else if (tab === 'shopping') {
      if (!shopName.trim()) return
      addShoppingItem({
        name: shopName.trim(),
        quantity: shopQty || '1',
        category: 'other',
        currency: settings.primaryCurrency,
        checked: false,
        addedBy: members[0]?.id || '',
      })
      toast.success(t('nav.shopping') + ' — ' + shopName.trim())
      setShopName('')
      setShopQty('1 un')
    }
    onClose()
  }

  const tabs: { id: QuickTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'tx', label: t('finances.newTransaction'), icon: ArrowLeftRight },
    { id: 'inbox', label: t('nav.inbox'), icon: Inbox },
    { id: 'task', label: t('nav.tasks'), icon: CheckSquare },
    { id: 'shopping', label: t('nav.shopping'), icon: ShoppingCart },
  ]

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('app.quickAdd')}
      subtitle={settings.familyName}
      maxWidth="max-w-lg"
    >
      <div className="flex min-h-full flex-col">
      <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--muted)] p-1 sm:grid-cols-4">
        {tabs.map((item) => {
          const Icon = item.icon
          const active = tab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-[11.5px] font-medium transition cursor-pointer ${
                active
                  ? 'bg-[var(--card)] text-[var(--fg)] shadow-xs'
                  : 'text-[var(--muted-fg)] hover:text-[var(--fg)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          )
        })}
      </div>

      <form onSubmit={handleSubmit} className="flex flex-1 flex-col space-y-3.5">
        {tab === 'tx' && (
          <>
            <div className="grid grid-cols-3 gap-2">
              {(['expense', 'income', 'transfer'] as TransactionType[]).map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setTxType(tp)}
                  className={`rounded-xl border py-2 text-[12.5px] font-medium transition cursor-pointer ${
                    txType === tp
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
              <Input value={txDesc} onChange={(e) => setTxDesc(e.target.value)} required placeholder={t('finances.transactionPlaceholder')} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.amount')}</label>
                <Input type="number" step="0.01" min="0" value={txAmount} onChange={(e) => setTxAmount(e.target.value)} required placeholder="0.00" />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.currency')}</label>
                <Select value={txCurrency} onChange={(e) => setTxCurrency(e.target.value as Currency)}>
                  <option value="EUR">EUR (€)</option>
                  <option value="BRL">BRL (R$)</option>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.category')}</label>
                <Select value={txCategory} onChange={(e) => setTxCategory(e.target.value as BudgetCategoryId)}>
                  {(['groceries', 'housing', 'utilities', 'transportation', 'education', 'healthcare', 'entertainment', 'children', 'shopping', 'travel', 'insurance', 'savings', 'other'] as BudgetCategoryId[]).map((c) => (
                    <option key={c} value={c}>{t(`categories.${c}`)}</option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">
                  {txType === 'expense' && (txRecurrence !== 'none' || txInstallments !== '1') ? t('finances.startDate') : t('app.date')}
                </label>
                <Input type="date" value={txDate} onChange={(e) => setTxDate(e.target.value)} />
              </div>
            </div>
            {txType === 'expense' && (
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('finances.recurringTitle')}</label>
                <Select
                  value={txRecurrence}
                  onChange={(e) => {
                    const next = e.target.value as RecurrenceType
                    setTxRecurrence(next)
                    if (next !== 'none' && txInstallments === '1') setTxInstallments('forever')
                  }}
                >
                  {RECURRENCE_OPTIONS.map((option) => (
                    <option key={option} value={option}>{t(`recurrence.${option}`)}</option>
                  ))}
                </Select>
                {txRecurrence !== 'none' && (
                  <p className="mt-1 text-[11px] text-[var(--muted-fg)]">{t('finances.recurringSub')}</p>
                )}
              </div>
            )}
            {txType === 'expense' && (
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('finances.installments')}</label>
                <Select
                  value={txInstallments}
                  onChange={(e) => {
                    const next = e.target.value
                    setTxInstallments(next)
                    if (next !== '1' && txRecurrence === 'none') setTxRecurrence('monthly')
                    if (next === '1' && txRecurrence !== 'none') setTxRecurrence('none')
                  }}
                >
                  {INSTALLMENT_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option === 'forever' ? t('finances.installmentsForever') : `${option}x`}
                    </option>
                  ))}
                </Select>
                {txInstallments !== '1' && (
                  <p className="mt-1 text-[11px] text-[var(--muted-fg)]">{t('finances.installmentsHint')}</p>
                )}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">
                  {txType === 'transfer' ? t('finances.transferFrom') : t('nav.accounts')}
                </label>
                <Select value={txAccount} onChange={(e) => setTxAccount(e.target.value)}>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>
                  ))}
                </Select>
              </div>
              {txType === 'transfer' ? (
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('finances.transferTo')}</label>
                  <Select value={txToAccount} onChange={(e) => setTxToAccount(e.target.value)}>
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>{a.name} ({a.currency})</option>
                    ))}
                  </Select>
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.member')}</label>
                  <Select value={txMember} onChange={(e) => setTxMember(e.target.value)}>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </Select>
                </div>
              )}
            </div>
          </>
        )}

        {tab === 'inbox' && (
          <>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('family.titleLabel')}</label>
              <Input value={inbTitle} onChange={(e) => setInbTitle(e.target.value)} required placeholder={t('family.inboxPlaceholder')} />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.category')}</label>
              <Select value={inbKind} onChange={(e) => setInbKind(e.target.value as typeof inbKind)}>
                <option value="receipt">{t('inbox.kindReceipt')}</option>
                <option value="document">{t('inbox.kindDocument')}</option>
                <option value="contract">{t('inbox.kindContract')}</option>
                <option value="expense">{t('family.kindExpense')}</option>
                <option value="task">{t('family.kindTask')}</option>
                <option value="reminder">{t('inbox.kindReminder')}</option>
                <option value="note">{t('inbox.kindNote')}</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.notes')}</label>
              <Textarea value={inbNotes} onChange={(e) => setInbNotes(e.target.value)} />
            </div>
          </>
        )}

        {tab === 'task' && (
          <>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('family.taskLabel')}</label>
              <Input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} required placeholder={t('family.taskPlaceholder')} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.member')}</label>
                <Select value={taskAssignee} onChange={(e) => setTaskAssignee(e.target.value)}>
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.date')}</label>
                <Input type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} />
              </div>
            </div>
          </>
        )}

        {tab === 'shopping' && (
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('family.itemLabel')}</label>
              <Input value={shopName} onChange={(e) => setShopName(e.target.value)} required placeholder={t('family.shoppingItemPlaceholder')} />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('family.qtyLabel')}</label>
              <Input value={shopQty} onChange={(e) => setShopQty(e.target.value)} placeholder={t('family.qtyUnit')} />
            </div>
          </div>
        )}

        <ModalActions>
          <ModalCancelButton />
          <Button type="submit">{t('app.save')}</Button>
        </ModalActions>
      </form>
      </div>
    </Modal>
  )
}
