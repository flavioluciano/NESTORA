import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'
import { Badge, Button, Card, Input, Modal, ModalActions, ModalCancelButton, Money, PageHeader, ProgressBar, Select } from '@/components/ui/primitives'
import { ItemActions } from '@/components/ui/ItemActions'
import { useNestoraStore } from '@/store/useNestoraStore'
import { convertCurrency } from '@/lib/currency'
import { formatDate } from '@/lib/format'
import type { Currency, DebtItem } from '@/types'

export function DebtsPage() {
  const { t } = useTranslation()
  const { debts, settings, addDebt, updateDebt, deleteDebt } = useNestoraStore()
  const primary = settings.primaryCurrency
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<DebtItem | null>(null)
  const [name, setName] = useState('')
  const [lender, setLender] = useState('')
  const [remaining, setRemaining] = useState('')
  const [payment, setPayment] = useState('')
  const [currency, setCurrency] = useState<Currency>(primary)
  const [endDate, setEndDate] = useState('2028-12-01')

  const totalDebt = debts.reduce((s, d) => s + convertCurrency(d.remainingBalance, d.currency, primary), 0)
  const monthlyService = debts.reduce((s, d) => s + convertCurrency(d.monthlyPayment, d.currency, primary), 0)

  const resetForm = () => {
    setEditing(null)
    setName('')
    setLender('')
    setRemaining('')
    setPayment('')
    setCurrency(primary)
    setEndDate('2028-12-01')
  }

  const openCreate = () => {
    resetForm()
    setOpen(true)
  }

  const openEdit = (debt: DebtItem) => {
    setEditing(debt)
    setName(debt.name)
    setLender(debt.lender)
    setRemaining(String(debt.remainingBalance))
    setPayment(String(debt.monthlyPayment))
    setCurrency(debt.currency)
    setEndDate(debt.endDate)
    setOpen(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.finances')}
        title={t('finances.debtsTitle')}
        description="Acompanhe financiamentos imobiliários, empréstimos e parcelamentos ativos em EUR e BRL."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nova dívida
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <p className="text-[11.5px] text-[var(--muted-fg)]">Saldo devedor consolidado ({primary})</p>
          <p className="mt-1 text-[28px] font-semibold"><Money amount={totalDebt} currency={primary} decimals={0} /></p>
        </Card>
        <Card className="p-5">
          <p className="text-[11.5px] text-[var(--muted-fg)]">Comprometimento mensal ({primary})</p>
          <p className="mt-1 text-[28px] font-semibold"><Money amount={monthlyService} currency={primary} decimals={0} /></p>
        </Card>
      </div>

      <div className="space-y-4">
        {debts.map((debt) => {
          const paidOff = debt.originalAmount - debt.remainingBalance
          const pct = Math.round((paidOff / Math.max(1, debt.originalAmount)) * 100)
          return (
            <Card key={debt.id} className="p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-[16px] font-semibold">{debt.name}</h3>
                    <Badge variant="outline">{debt.currency}</Badge>
                    <ItemActions
                      name={debt.name}
                      onEdit={() => openEdit(debt)}
                      onDelete={() => {
                        deleteDebt(debt.id)
                        toast.success(t('app.deletedNamed', { name: debt.name }))
                      }}
                    />
                  </div>
                  <p className="mt-0.5 text-[12.5px] text-[var(--muted-fg)]">
                    {debt.lender} · Taxa {debt.interestRate}% a.a. · Quitação prevista: {formatDate(debt.endDate, settings.language, settings.timezone, 'monthYear')}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-[22px] font-semibold tabular-nums">
                    <Money amount={debt.remainingBalance} currency={debt.currency} decimals={0} />
                  </p>
                  <p className="text-[11.5px] text-[var(--muted-fg)]">
                    Parcela: <Money amount={debt.monthlyPayment} currency={debt.currency} />
                  </p>
                </div>
              </div>
              <div className="mt-4">
                <div className="mb-1.5 flex justify-between text-[12px]">
                  <span className="text-[var(--muted-fg)]">{pct}% amortizado</span>
                  <span className="text-[var(--muted-fg)]">
                    Original: <Money amount={debt.originalAmount} currency={debt.currency} decimals={0} />
                  </span>
                </div>
                <ProgressBar value={paidOff} max={debt.originalAmount} color="#21483C" />
              </div>
            </Card>
          )
        })}
      </div>

      <Modal open={open} onClose={() => { setOpen(false); resetForm() }} title={editing ? t('app.edit') : 'Nova dívida'}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim() || !Number(remaining)) return
            if (editing) {
              updateDebt(editing.id, {
                name: name.trim(),
                lender: lender.trim() || 'Credor',
                remainingBalance: Number(remaining),
                monthlyPayment: Number(payment) || 0,
                currency,
                endDate,
              })
              toast.success(t('app.savedNamed', { name: name.trim() }))
            } else {
              addDebt({
                name: name.trim(),
                lender: lender.trim() || 'Credor',
                type: 'personal_loan',
                originalAmount: Number(remaining),
                remainingBalance: Number(remaining),
                currency,
                interestRate: 0,
                monthlyPayment: Number(payment) || 0,
                nextDueDate: endDate,
                endDate,
              })
              toast.success('Dívida adicionada!')
            }
            setOpen(false)
            resetForm()
          }}
        >
          <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Nome" />
          <Input value={lender} onChange={(e) => setLender(e.target.value)} placeholder="Credor" />
          <div className="grid grid-cols-2 gap-3">
            <Input type="number" value={remaining} onChange={(e) => setRemaining(e.target.value)} required placeholder="Saldo devedor" />
            <Input type="number" value={payment} onChange={(e) => setPayment(e.target.value)} placeholder="Parcela" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
              <option value="EUR">EUR</option>
              <option value="BRL">BRL</option>
            </Select>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <ModalActions>
            <ModalCancelButton />
            <Button type="submit">{t('app.save')}</Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  )
}
