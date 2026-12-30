import React, { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Plus, Target } from 'lucide-react'
import { Badge, Button, Card, Input, MemberAvatar, Modal, ModalActions, ModalCancelButton, Money, PageHeader, ProgressBar, Select } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { ItemActions } from '@/components/ui/ItemActions'
import { formatDate } from '@/lib/format'
import { formatMoney } from '@/lib/currency'
import type { Currency, FinancialGoal } from '@/types'

export function GoalsPage() {
  const { t } = useTranslation()
  const { goals, members, settings, accounts, addGoal, updateGoal, deleteGoal, contributeGoal } = useNestoraStore()
  const cashAccounts = useMemo(
    () => accounts.filter((account) => account.type === 'checking' || account.type === 'savings' || account.type === 'cash' || account.type === 'investment'),
    [accounts]
  )
  const [createOpen, setCreateOpen] = useState(false)
  const [editing, setEditing] = useState<FinancialGoal | null>(null)
  const [contribGoal, setContribGoal] = useState<FinancialGoal | null>(null)
  const [contribAmount, setContribAmount] = useState('250')
  const [contribMember, setContribMember] = useState(members[0]?.id || '')
  const [contribAccount, setContribAccount] = useState(cashAccounts[0]?.id || '')

  const [title, setTitle] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [currency, setCurrency] = useState<Currency>(settings.primaryCurrency)
  const [targetDate, setTargetDate] = useState('2028-06-01')

  const resetGoalForm = () => {
    setEditing(null)
    setTitle('')
    setTargetAmount('')
    setCurrency(settings.primaryCurrency)
    setTargetDate('2028-06-01')
  }

  const openCreate = () => {
    resetGoalForm()
    setCreateOpen(true)
  }

  const openEdit = (goal: FinancialGoal) => {
    setEditing(goal)
    setTitle(goal.title)
    setTargetAmount(String(goal.targetAmount))
    setCurrency(goal.currency)
    setTargetDate(goal.targetDate)
    setCreateOpen(true)
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !Number(targetAmount)) {
      toast.error(t('family.amountInvalid'))
      return
    }
    if (editing) {
      updateGoal(editing.id, {
        title: title.trim(),
        targetAmount: Number(targetAmount),
        currency,
        targetDate,
        monthlyContribution: Math.round(Number(targetAmount) / 18),
      })
      toast.success(t('app.savedNamed', { name: title.trim() }))
    } else {
      addGoal({
        title: title.trim(),
        category: 'holiday',
        targetAmount: Number(targetAmount),
        currentAmount: 0,
        currency,
        targetDate,
        monthlyContribution: Math.round(Number(targetAmount) / 18),
        contributors: [],
        history: [],
        color: '#21483C',
        icon: 'Target',
      })
      toast.success(t('family.goalCreated'))
    }
    setCreateOpen(false)
    resetGoalForm()
  }

  const openContribute = (goal: FinancialGoal) => {
    setContribGoal(goal)
    setContribAmount(String(goal.monthlyContribution || 250))
    setContribMember(members[0]?.id || '')
    setContribAccount(cashAccounts[0]?.id || '')
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.family')}
        title={t('nav.goals')}
        description={t('family.goalsSub')}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            {t('family.newGoalAction')}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {goals.map((g) => {
          const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))
          return (
            <Card key={g.id} className="p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl text-[#F7F5EF]" style={{ backgroundColor: g.color }}>
                    <Target className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-[16px] font-semibold">{g.title}</h3>
                    <p className="text-[12px] text-[var(--muted-fg)]">
                      {t('family.goalDue', { date: formatDate(g.targetDate, settings.language, settings.timezone, 'monthYear') })}{' '}
                      <Money amount={g.monthlyContribution} currency={g.currency} decimals={0} />
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Badge variant="sage">{pct}%</Badge>
                  <ItemActions
                    name={g.title}
                    onEdit={() => openEdit(g)}
                    onDelete={() => {
                      deleteGoal(g.id)
                      toast.success(t('app.deletedNamed', { name: g.title }))
                    }}
                  />
                </div>
              </div>

              <div>
                <ProgressBar value={g.currentAmount} max={g.targetAmount} color={g.color} className="h-2.5" />
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-[22px] font-semibold tabular-nums">
                    <Money amount={g.currentAmount} currency={g.currency} decimals={0} />
                  </span>
                  <span className="text-[13px] text-[var(--muted-fg)] tabular-nums">
                    {t('family.ofTarget')} <Money amount={g.targetAmount} currency={g.currency} decimals={0} />
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border)] pt-3">
                <div className="flex -space-x-1.5">
                  {g.contributors.map((c) => {
                    const m = members.find((x) => x.id === c.memberId)
                    return m ? <MemberAvatar key={c.memberId} initials={m.initials} color={m.avatarColor} size="sm" title={`${m.name}: ${c.amount}`} /> : null
                  })}
                </div>
                <Button size="sm" variant="outline" onClick={() => openContribute(g)}>
                  + {t('family.contributeAction')}
                </Button>
              </div>
            </Card>
          )
        })}
      </div>

      <Modal open={createOpen} onClose={() => { setCreateOpen(false); resetGoalForm() }} title={editing ? t('app.edit') : t('family.newGoal')}>
        <form onSubmit={handleCreate} className="space-y-3.5">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder={t('family.newGoal')} />
          <div className="grid grid-cols-2 gap-3">
            <Input type="number" min="1" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} required placeholder={t('app.amount')} />
            <Select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
              <option value="EUR">EUR</option>
              <option value="BRL">BRL</option>
            </Select>
          </div>
          <Input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
          <ModalActions>
            <ModalCancelButton />
            <Button type="submit">{t('app.save')}</Button>
          </ModalActions>
        </form>
      </Modal>

      <Modal open={Boolean(contribGoal)} onClose={() => setContribGoal(null)} title={t('family.contributeTitle', { name: contribGoal?.title || '' })}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!contribGoal) return
            const amount = Number(contribAmount)
            if (!amount || amount <= 0) {
              toast.error(t('family.amountInvalid'))
              return
            }
            const ok = contributeGoal(contribGoal.id, amount, contribMember, contribAccount)
            if (!ok) {
              toast.error(t('family.insufficientFunds'))
              return
            }
            toast.success(t('family.contributed'))
            setContribGoal(null)
          }}
          className="space-y-3.5"
        >
          <Input type="number" min="1" step="0.01" value={contribAmount} onChange={(e) => setContribAmount(e.target.value)} required />
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('family.fromAccount')}</label>
            <Select value={contribAccount} onChange={(e) => setContribAccount(e.target.value)} required>
              {cashAccounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name} · {formatMoney(account.balance, account.currency, settings.language)}
                </option>
              ))}
            </Select>
          </div>
          <Select value={contribMember} onChange={(e) => setContribMember(e.target.value)}>
            {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </Select>
          <ModalActions>
            <ModalCancelButton />
            <Button type="submit">{t('app.confirm')}</Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  )
}
