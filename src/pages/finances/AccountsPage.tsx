import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Link } from 'react-router-dom'
import { Banknote, Building2, CreditCard, Landmark, Plus, TrendingUp, Wallet } from 'lucide-react'
import { Badge, Button, Card, Input, Modal, ModalActions, ModalCancelButton, Money, PageHeader, ProgressBar, Select } from '@/components/ui/primitives'
import { ItemActions } from '@/components/ui/ItemActions'
import { useNestoraStore } from '@/store/useNestoraStore'
import type { AccountType, Currency, FinancialAccount } from '@/types'

const TYPE_ICON: Record<AccountType, React.ComponentType<{ className?: string }>> = {
  checking: Building2,
  savings: Wallet,
  cash: Banknote,
  credit_card: CreditCard,
  investment: TrendingUp,
}

export function AccountsPage() {
  const { t } = useTranslation()
  const { accounts, members, settings, addAccount, updateAccount, deleteAccount } = useNestoraStore()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<FinancialAccount | null>(null)
  const [name, setName] = useState('')
  const [institution, setInstitution] = useState('')
  const [type, setType] = useState<AccountType>('checking')
  const [currency, setCurrency] = useState<Currency>(settings.primaryCurrency)
  const [balance, setBalance] = useState('')
  const [ownerId, setOwnerId] = useState(members[0]?.id || '')

  const resetForm = () => {
    setEditing(null)
    setName('')
    setInstitution('')
    setType('checking')
    setCurrency(settings.primaryCurrency)
    setBalance('')
    setOwnerId(members[0]?.id || '')
  }

  const openCreate = () => {
    resetForm()
    setOpen(true)
  }

  const openEdit = (account: FinancialAccount) => {
    setEditing(account)
    setName(account.name)
    setInstitution(account.institution)
    setType(account.type)
    setCurrency(account.currency)
    setBalance(String(account.balance))
    setOwnerId(account.ownerId)
    setOpen(true)
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const payload = {
      name: name.trim(),
      institution: institution.trim() || 'Institution',
      type,
      currency,
      balance: Number(balance) || 0,
      ownerId,
      lastFour: editing?.lastFour || String(Math.floor(1000 + Math.random() * 9000)),
      color: currency === 'EUR' ? '#21483C' : '#C5A476',
      isShared: true,
    }
    if (editing) {
      updateAccount(editing.id, payload)
      toast.success(t('app.savedNamed', { name: payload.name }))
    } else {
      addAccount(payload)
      toast.success(t('finances.addAccount'))
    }
    setOpen(false)
    resetForm()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.finances')}
        title={t('finances.accountsTitle')}
        description={t('finances.accountsSub')}
        actions={
          <div className="flex gap-2">
            <Link to="/finances/banks">
              <Button size="sm" variant="outline">
                <Landmark className="h-4 w-4" />
                {t('finances.openBankAssist')}
              </Button>
            </Link>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              {t('finances.addAccount')}
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {accounts.map((acc) => {
          const Icon = TYPE_ICON[acc.type]
          const owner = members.find((m) => m.id === acc.ownerId)
          const usedLimit = acc.type === 'credit_card' && acc.creditLimit ? Math.abs(acc.balance) : 0
          return (
            <Card key={acc.id} className="overflow-hidden">
              <div className="h-1.5 w-full" style={{ backgroundColor: acc.color }} />
              <div className="p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-[#F7F5EF]"
                      style={{ backgroundColor: acc.color }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-[14.5px] font-semibold leading-tight">{acc.name}</h3>
                      <p className="text-[12px] text-[var(--muted-fg)]">
                        {acc.institution} · •••• {acc.lastFour}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Badge variant="outline">{acc.currency}</Badge>
                    <ItemActions
                      name={acc.name}
                      onEdit={() => openEdit(acc)}
                      onDelete={() => {
                        const ok = deleteAccount(acc.id)
                        if (!ok) {
                          toast.error(t('app.cannotDeleteAccountInUse'))
                          return
                        }
                        toast.success(t('app.deletedNamed', { name: acc.name }))
                      }}
                    />
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--muted-fg)]">
                    {acc.type === 'credit_card' ? 'Fatura atual' : 'Saldo nativo'}
                  </p>
                  <p className={`mt-1 text-[26px] font-semibold tracking-[-0.02em] ${acc.balance < 0 ? 'text-[#B4433B]' : ''}`}>
                    <Money amount={acc.balance} currency={acc.currency} />
                  </p>
                  {acc.currency !== settings.primaryCurrency && (
                    <p className="text-[11.5px] text-[var(--muted-fg)]">
                      ≈ <Money amount={acc.balance} currency={acc.currency} convert /> ({settings.primaryCurrency})
                    </p>
                  )}
                </div>

                {acc.type === 'credit_card' && acc.creditLimit && (
                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-[11px] text-[var(--muted-fg)]">
                      <span>Limite utilizado</span>
                      <span>
                        <Money amount={usedLimit} currency={acc.currency} decimals={0} /> /{' '}
                        <Money amount={acc.creditLimit} currency={acc.currency} decimals={0} />
                      </span>
                    </div>
                    <ProgressBar value={usedLimit} max={acc.creditLimit} color="#C5A476" />
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-[11.5px] text-[var(--muted-fg)]">
                  <span>{owner?.name || 'Família'}</span>
                  <span className="capitalize">{acc.type.replace('_', ' ')}</span>
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      <Modal open={open} onClose={() => { setOpen(false); resetForm() }} title={editing ? t('app.edit') : t('finances.addAccount')}>
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">Nome da conta</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Ex: Revolut EUR, Nubank" />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">Instituição</label>
            <Input value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="Banco" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">Tipo</label>
              <Select value={type} onChange={(e) => setType(e.target.value as AccountType)}>
                <option value="checking">Conta corrente</option>
                <option value="savings">Poupança / Vault</option>
                <option value="credit_card">Cartão de crédito</option>
                <option value="investment">Investimentos</option>
                <option value="cash">Dinheiro</option>
              </Select>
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
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{editing ? 'Saldo' : 'Saldo inicial'}</label>
              <Input type="number" step="0.01" value={balance} onChange={(e) => setBalance(e.target.value)} required />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">Titular</label>
              <Select value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
                {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </Select>
            </div>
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
