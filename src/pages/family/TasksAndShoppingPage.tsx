import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Check, ExternalLink, Plus, Store, Trash2 } from 'lucide-react'
import { Badge, Button, Card, Input, MemberAvatar, Money, PageHeader, Select } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { formatDate } from '@/lib/format'
import { formatMoney } from '@/lib/currency'
import { IRISH_SUPERMARKETS, matchReferenceProducts } from '@/services/irishMarkets'

export function TasksPage() {
  const { t } = useTranslation()
  const { tasks, members, settings, addTask, updateTaskStatus } = useNestoraStore()
  const [title, setTitle] = useState('')
  const [assigneeId, setAssigneeId] = useState(members[0]?.id || '')
  const [dueDate, setDueDate] = useState('2027-01-10')

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    addTask({ title: title.trim(), assigneeId, dueDate, priority: 'medium', status: 'todo', category: 'Família' })
    setTitle('')
    toast.success(t('family.taskCreated'))
  }

  return (
    <div className="space-y-5">
      <PageHeader eyebrow={t('navGroups.family')} title={t('nav.tasks')} description={t('family.tasksSub')} />

      <Card className="p-4">
        <form onSubmit={handleAdd} className="flex flex-col gap-2.5 sm:flex-row">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('family.tasksPlaceholder')} className="flex-1" />
          <Select value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)} className="sm:w-44">
            {members.map((m) => <option key={m.id} value={m.id}>{m.nickname}</option>)}
          </Select>
          <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="sm:w-40" />
          <Button type="submit"><Plus className="h-4 w-4" />{t('app.add')}</Button>
        </form>
      </Card>

      <div className="space-y-2.5">
        {tasks.map((task) => {
          const member = members.find((m) => m.id === task.assigneeId)
          const done = task.status === 'done'
          return (
            <Card key={task.id} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => updateTaskStatus(task.id, done ? 'todo' : 'done')}
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition cursor-pointer ${
                    done ? 'border-[#2C6E58] bg-[#2C6E58] text-white' : 'border-[var(--input)] hover:border-[#21483C]'
                  }`}
                >
                  {done && <Check className="h-3.5 w-3.5" />}
                </button>
                <div className="min-w-0">
                  <p className={`text-[13.5px] font-medium ${done ? 'line-through text-[var(--muted-fg)]' : ''}`}>{task.title}</p>
                  <p className="text-[11px] text-[var(--muted-fg)]">
                    {task.category} · {formatDate(task.dueDate, settings.language, settings.timezone, 'dayMonth')}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge variant={task.priority === 'high' ? 'warning' : 'default'}>{task.priority}</Badge>
                {member && <MemberAvatar initials={member.initials} color={member.avatarColor} size="xs" title={member.name} />}
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

export function ShoppingListPage() {
  const { t } = useTranslation()
  const { shopping, settings, members, addShoppingItem, toggleShoppingItem, removeShoppingItem } = useNestoraStore()
  const confirm = useConfirm()
  const [name, setName] = useState('')
  const [qty, setQty] = useState('1 un')

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    addShoppingItem({
      name: name.trim(),
      quantity: qty || '1',
      category: 'other',
      currency: settings.primaryCurrency,
      checked: false,
      addedBy: members[0]?.id || 'mem_rafael',
    })
    setName('')
  }

  // Compare active shopping items across Ireland supermarkets (reference index)
  const basketComparison = useMemo(() => {
    const activeItems = shopping.filter((i) => !i.checked)
    const totals = IRISH_SUPERMARKETS.map((store) => {
      let sum = 0
      let matched = 0
      activeItems.forEach((item) => {
        const hit = matchReferenceProducts(item.name.replace(/\(.*?\)/g, ''))[0]
        if (hit && activeItems.length > 0) {
          sum += hit.prices[store.id]
          matched += 1
        } else if (item.estimatedPrice) {
          const factor = store.id === 'lidl' || store.id === 'aldi' ? 0.91 : store.id === 'supervalu' ? 1.05 : store.id === 'dunnes' ? 0.97 : 1
          sum += item.estimatedPrice * factor
        }
      })
      return { store, total: Number(sum.toFixed(2)), matched }
    }).sort((a, b) => a.total - b.total)
    return { activeCount: activeItems.length, totals }
  }, [shopping])

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('navGroups.family')}
        title={t('nav.shopping')}
        description={t('family.shoppingSub')}
        actions={
          <Link to="/family/markets">
            <Button size="sm" variant="champagne">
              <Store className="h-4 w-4" />
              {t('family.marketsCta')}
            </Button>
          </Link>
        }
      />

      {/* Live basket comparison strip */}
      {basketComparison.activeCount > 0 && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
          {basketComparison.totals.map((entry, idx) => (
            <Card
              key={entry.store.id}
              className={`relative overflow-hidden p-3.5 ${idx === 0 ? 'ring-2 ring-emerald-500 border-emerald-500/40' : ''}`}
            >
              <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: entry.store.color }} />
              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[12px] font-bold">{entry.store.shortName}</span>
                {idx === 0 && <Badge variant="success" className="text-[9px] px-1.5">{t('family.bestStore')}</Badge>}
              </div>
              <p className="mt-1 text-[18px] font-bold tabular-nums">
                {formatMoney(entry.total, 'EUR', settings.language)}
              </p>
              <p className="text-[10px] text-[var(--muted-fg)]">{t('family.estimate', { count: basketComparison.activeCount })}</p>
            </Card>
          ))}
        </div>
      )}

      <Card className="p-4">
        <form onSubmit={handleAdd} className="flex flex-col gap-2.5 sm:flex-row">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('family.shoppingPlaceholder')} className="flex-1" />
          <Input value={qty} onChange={(e) => setQty(e.target.value)} placeholder={t('family.qtyPlaceholder')} className="sm:w-28" />
          <Button type="submit"><Plus className="h-4 w-4" />{t('app.add')}</Button>
        </form>
      </Card>

      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {shopping.map((item) => (
          <Card key={item.id} className="p-3.5 flex items-center justify-between gap-3">
            <label className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer">
              <input
                type="checkbox"
                checked={item.checked}
                onChange={() => toggleShoppingItem(item.id)}
                className="h-4 w-4 accent-[#0F766E]"
              />
              <div className="min-w-0">
                <p className={`text-[13.5px] font-medium truncate ${item.checked ? 'line-through text-[var(--muted-fg)]' : ''}`}>{item.name}</p>
                <p className="text-[11px] text-[var(--muted-fg)]">{item.quantity} · {item.category}</p>
              </div>
            </label>
            <div className="flex items-center gap-2">
              {item.estimatedPrice && (
                <span className="text-[12px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  <Money amount={item.estimatedPrice} currency={item.currency} />
                </span>
              )}
              <a
                href={`https://www.tesco.ie/groceries/en-IE/search?query=${encodeURIComponent(item.name.replace(/\(.*?\)/g, '').trim())}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded p-1 text-[var(--muted-fg)] hover:text-[#00539F]"
                title="Ver no Tesco.ie"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                onClick={async () => {
                  const ok = await confirm({
                    message: t('app.confirmRemoveNamed', { name: item.name }),
                    confirmLabel: t('app.delete'),
                    tone: 'danger',
                  })
                  if (!ok) return
                  removeShoppingItem(item.id)
                  toast.success(t('app.deletedNamed', { name: item.name }))
                }}
                aria-label={t('app.delete')}
                title={t('app.delete')}
                className="rounded p-1 text-[var(--muted-fg)] hover:text-[#B4433B] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
