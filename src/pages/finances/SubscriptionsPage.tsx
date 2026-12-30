import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Plus } from 'lucide-react'
import { Badge, Button, Card, Input, Modal, ModalActions, ModalCancelButton, Money, PageHeader, Select } from '@/components/ui/primitives'
import { ItemActions } from '@/components/ui/ItemActions'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { useFamilyMetrics } from '@/hooks/useFamilyMetrics'
import { formatDate } from '@/lib/format'
import type { Currency, SubscriptionItem } from '@/types'

export function SubscriptionsPage() {
  const { t } = useTranslation()
  const { settings, subscriptions, accounts, members, addSubscription, updateSubscription, updateSubscriptionStatus, deleteSubscription } = useNestoraStore()
  const confirm = useConfirm()
  const metrics = useFamilyMetrics()
  const primary = settings.primaryCurrency
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<SubscriptionItem | null>(null)
  const [name, setName] = useState('')
  const [provider, setProvider] = useState('')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState<Currency>(primary)
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('monthly')
  const [nextBillingDate, setNextBillingDate] = useState('2027-01-01')

  const cancelCount = subscriptions.filter((s) => s.status === 'cancel_candidate').length

  const resetForm = () => {
    setEditing(null)
    setName('')
    setProvider('')
    setAmount('')
    setCurrency(primary)
    setCycle('monthly')
    setNextBillingDate('2027-01-01')
  }

  const openCreate = () => {
    resetForm()
    setOpen(true)
  }

  const openEdit = (sub: SubscriptionItem) => {
    setEditing(sub)
    setName(sub.name)
    setProvider(sub.provider)
    setAmount(String(sub.amount))
    setCurrency(sub.currency)
    setCycle(sub.cycle)
    setNextBillingDate(sub.nextBillingDate)
    setOpen(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.finances')}
        title={t('finances.subscriptionsTitle')}
        description={t('finances.subscriptionsSub')}
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Nova assinatura
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-[11.5px] text-[var(--muted-fg)]">{t('finances.monthlyBurn')}</p>
          <p className="mt-1 text-[26px] font-semibold"><Money amount={metrics.monthlySubscriptions} currency={primary} /></p>
        </Card>
        <Card className="p-5">
          <p className="text-[11.5px] text-[var(--muted-fg)]">{t('finances.annualBurn')}</p>
          <p className="mt-1 text-[26px] font-semibold"><Money amount={metrics.monthlySubscriptions * 12} currency={primary} decimals={0} /></p>
        </Card>
        <Card className="p-5">
          <p className="text-[11.5px] text-[var(--muted-fg)]">Candidatas a revisão</p>
          <p className="mt-1 text-[26px] font-semibold text-[#B57F35] tabular-nums">{cancelCount}</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {subscriptions.map((sub) => (
          <Card key={sub.id} className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[13px] font-bold text-[#F7F5EF]"
                style={{ backgroundColor: sub.color }}
              >
                {sub.logoInitials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-semibold">{sub.name}</p>
                <p className="text-[11.5px] text-[var(--muted-fg)]">
                  {sub.provider} · {t('finances.nextBilling')}: {formatDate(sub.nextBillingDate, settings.language, settings.timezone, 'dayMonth')} · {sub.cycle === 'annual' ? t('finances.cycleAnnual') : t('finances.cycleMonthly')}
                </p>
                {sub.notes && <p className="mt-0.5 text-[11px] text-[#9E7E50]">{sub.notes}</p>}
              </div>
            </div>
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <span className="text-[15px] font-semibold tabular-nums">
                <Money amount={sub.amount} currency={sub.currency} />
              </span>
              <div className="flex items-center gap-1.5">
                <Badge variant={sub.status === 'active' ? 'success' : sub.status === 'cancel_candidate' ? 'warning' : 'default'}>
                  {t(`status.${sub.status}`)}
                </Badge>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={async () => {
                    const next = sub.status === 'paused' ? 'active' : 'paused'
                    const ok = await confirm({
                      message:
                        next === 'paused'
                          ? t('app.confirmPauseNamed', { name: sub.name })
                          : t('app.confirmResumeNamed', { name: sub.name }),
                    })
                    if (!ok) return
                    updateSubscriptionStatus(sub.id, next)
                    toast.success(`${sub.name} → ${t(`status.${next}`)}`)
                  }}
                >
                  {sub.status === 'paused' ? t('app.resume') : t('app.pause')}
                </Button>
                <ItemActions
                  name={sub.name}
                  onEdit={() => openEdit(sub)}
                  onDelete={() => {
                    deleteSubscription(sub.id)
                    toast.success(t('app.deletedNamed', { name: sub.name }))
                  }}
                />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={open} onClose={() => { setOpen(false); resetForm() }} title={editing ? t('app.edit') : 'Nova assinatura'}>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim() || !Number(amount)) return
            const payload = {
              name: name.trim(),
              provider: provider.trim() || name.trim(),
              category: 'subscriptions' as const,
              amount: Number(amount),
              currency,
              cycle,
              nextBillingDate,
              accountId: accounts[0]?.id || '',
              memberId: members[0]?.id || '',
              status: editing?.status || 'active',
              logoInitials: name.trim().slice(0, 2).toUpperCase(),
              color: '#21483C',
            }
            if (editing) {
              updateSubscription(editing.id, payload)
              toast.success(t('app.savedNamed', { name: payload.name }))
            } else {
              addSubscription(payload)
              toast.success('Assinatura adicionada!')
            }
            setOpen(false)
            resetForm()
          }}
        >
          <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Nome" />
          <Input value={provider} onChange={(e) => setProvider(e.target.value)} placeholder="Fornecedor" />
          <div className="grid grid-cols-2 gap-3">
            <Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required placeholder={t('app.amount')} />
            <Select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
              <option value="EUR">EUR</option>
              <option value="BRL">BRL</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select value={cycle} onChange={(e) => setCycle(e.target.value as 'monthly' | 'annual')}>
              <option value="monthly">{t('finances.cycleMonthly')}</option>
              <option value="annual">{t('finances.cycleAnnual')}</option>
            </Select>
            <Input type="date" value={nextBillingDate} onChange={(e) => setNextBillingDate(e.target.value)} />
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
