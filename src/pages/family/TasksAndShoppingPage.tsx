import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Check, ExternalLink, Plus, Store } from 'lucide-react'
import { Badge, Button, Card, Input, MemberAvatar, Modal, ModalActions, ModalCancelButton, Money, PageHeader, Select } from '@/components/ui/primitives'
import { ItemActions } from '@/components/ui/ItemActions'
import type { FamilyTask, ShoppingItem } from '@/types'
import { useNestoraStore } from '@/store/useNestoraStore'
import { formatDate } from '@/lib/format'
import { formatMoney } from '@/lib/currency'
import { IRISH_SUPERMARKETS, matchReferenceProducts } from '@/services/irishMarkets'

const COUNT_UNITS = new Set(['', 'un', 'pc', 'pcs', 'und', 'unid', 'unidade', 'unidades'])

function parseShoppingQuantity(quantity: string) {
  const match = quantity.trim().match(/^(\d+(?:[.,]\d+)?)(?:\s*([A-Za-zÀ-ÿ]{1,12}))?$/)
  if (!match) return null
  const count = Number(match[1].replace(',', '.'))
  if (!Number.isFinite(count) || count <= 0) return null
  return { count, unit: (match[2] || '').trim() }
}

function formatShoppingQuantity(count: number, unit: string) {
  const safeCount = Number.isFinite(count) && count > 0 ? count : 1
  const normalized = Number.isInteger(safeCount) ? String(safeCount) : String(safeCount)
  return unit.trim() ? `${normalized} ${unit.trim()}` : normalized
}

function shoppingCount(quantity: string) {
  const parsed = parseShoppingQuantity(quantity)
  if (!parsed) return 1
  return COUNT_UNITS.has(parsed.unit.toLowerCase()) ? parsed.count : 1
}

function canStepQuantity(quantity: string) {
  const parsed = parseShoppingQuantity(quantity)
  return Boolean(parsed && COUNT_UNITS.has(parsed.unit.toLowerCase()))
}

export function TasksPage() {
  const { t } = useTranslation()
  const { tasks, members, settings, addTask, updateTask, updateTaskStatus, deleteTask } = useNestoraStore()
  const [title, setTitle] = useState('')
  const [assigneeId, setAssigneeId] = useState(members[0]?.id || '')
  const [dueDate, setDueDate] = useState('2027-01-10')
  const [editing, setEditing] = useState<FamilyTask | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editAssignee, setEditAssignee] = useState('')
  const [editDue, setEditDue] = useState('')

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
                <ItemActions
                  name={task.title}
                  onEdit={() => {
                    setEditing(task)
                    setEditTitle(task.title)
                    setEditAssignee(task.assigneeId)
                    setEditDue(task.dueDate)
                  }}
                  onDelete={() => {
                    deleteTask(task.id)
                    toast.success(t('app.deletedNamed', { name: task.title }))
                  }}
                />
              </div>
            </Card>
          )
        })}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={t('app.edit')}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!editing || !editTitle.trim()) return
            updateTask(editing.id, { title: editTitle.trim(), assigneeId: editAssignee, dueDate: editDue })
            toast.success(t('app.savedNamed', { name: editTitle.trim() }))
            setEditing(null)
          }}
          className="space-y-3"
        >
          <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required />
          <Select value={editAssignee} onChange={(e) => setEditAssignee(e.target.value)}>
            {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </Select>
          <Input type="date" value={editDue} onChange={(e) => setEditDue(e.target.value)} />
          <ModalActions>
            <ModalCancelButton />
            <Button type="submit">{t('app.save')}</Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  )
}

export function ShoppingListPage() {
  const { t } = useTranslation()
  const { shopping, settings, members, addShoppingItem, updateShoppingItem, toggleShoppingItem, removeShoppingItem } = useNestoraStore()
  const [name, setName] = useState('')
  const [qtyCount, setQtyCount] = useState('1')
  const [qtyUnit, setQtyUnit] = useState('un')
  const [editingItem, setEditingItem] = useState<ShoppingItem | null>(null)
  const [editName, setEditName] = useState('')
  const [editQtyCount, setEditQtyCount] = useState('1')
  const [editQtyUnit, setEditQtyUnit] = useState('un')
  const [editQtyText, setEditQtyText] = useState('')

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    addShoppingItem({
      name: name.trim(),
      quantity: formatShoppingQuantity(Number(qtyCount), qtyUnit || 'un'),
      category: 'other',
      currency: settings.primaryCurrency,
      checked: false,
      addedBy: members[0]?.id || '',
    })
    setName('')
    setQtyCount('1')
    setQtyUnit('un')
  }

  const changeItemQuantity = (item: ShoppingItem, delta: number) => {
    const parsed = parseShoppingQuantity(item.quantity)
    if (!parsed) return
    updateShoppingItem(item.id, {
      quantity: formatShoppingQuantity(Math.max(1, parsed.count + delta), parsed.unit || 'un'),
    })
  }

  // Compare active shopping items across Ireland supermarkets (reference index)
  const basketComparison = useMemo(() => {
    const activeItems = shopping.filter((i) => !i.checked)
    const totals = IRISH_SUPERMARKETS.map((store) => {
      let sum = 0
      let matched = 0
      activeItems.forEach((item) => {
        const hit = matchReferenceProducts(item.name.replace(/\(.*?\)/g, ''))[0]
        const count = shoppingCount(item.quantity)
        if (hit && activeItems.length > 0) {
          sum += hit.prices[store.id] * count
          matched += 1
        } else if (item.estimatedPrice) {
          const factor = store.id === 'lidl' || store.id === 'aldi' ? 0.91 : store.id === 'supervalu' ? 1.05 : store.id === 'dunnes' ? 0.97 : 1
          sum += item.estimatedPrice * factor * count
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
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-2.5 sm:grid-cols-[minmax(0,1fr)_6.5rem_6.5rem_auto]">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('family.itemLabel')}</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('family.shoppingPlaceholder')} />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('family.qtyLabel')}</label>
            <Input
              type="number"
              min="1"
              step="1"
              value={qtyCount}
              onChange={(e) => setQtyCount(e.target.value)}
              aria-label={t('family.qtyLabel')}
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('family.unitLabel')}</label>
            <Input value={qtyUnit} onChange={(e) => setQtyUnit(e.target.value)} placeholder={t('family.qtyUnit')} />
          </div>
          <div className="flex items-end">
            <Button type="submit" className="w-full sm:w-auto"><Plus className="h-4 w-4" />{t('app.add')}</Button>
          </div>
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
                <p className="text-[12px] font-medium text-[var(--fg)]">
                  {t('family.qtyLabel')}: {item.quantity}
                </p>
              </div>
            </label>
            <div className="flex items-center gap-2">
              {canStepQuantity(item.quantity) && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => changeItemQuantity(item, -1)}
                    aria-label={t('family.qtyDecrease')}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] text-[14px] cursor-pointer hover:bg-[var(--muted)]"
                  >
                    −
                  </button>
                  <span className="min-w-8 text-center text-[12.5px] font-semibold tabular-nums">{item.quantity}</span>
                  <button
                    type="button"
                    onClick={() => changeItemQuantity(item, 1)}
                    aria-label={t('family.qtyIncrease')}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] text-[14px] cursor-pointer hover:bg-[var(--muted)]"
                  >
                    +
                  </button>
                </div>
              )}
              {item.estimatedPrice && (
                <span className="text-[12px] font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                  <Money amount={item.estimatedPrice * shoppingCount(item.quantity)} currency={item.currency} />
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
              <ItemActions
                name={item.name}
                onEdit={() => {
                  const parsed = parseShoppingQuantity(item.quantity)
                  setEditingItem(item)
                  setEditName(item.name)
                  setEditQtyCount(parsed ? String(parsed.count) : '1')
                  setEditQtyUnit(parsed ? (parsed.unit || 'un') : '')
                  setEditQtyText(parsed ? '' : item.quantity)
                }}
                onDelete={() => {
                  removeShoppingItem(item.id)
                  toast.success(t('app.deletedNamed', { name: item.name }))
                }}
              />
            </div>
          </Card>
        ))}
      </div>

      <Modal open={Boolean(editingItem)} onClose={() => setEditingItem(null)} title={t('app.edit')}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!editingItem || !editName.trim()) return
            updateShoppingItem(editingItem.id, {
              name: editName.trim(),
              quantity: editQtyText.trim() || formatShoppingQuantity(Number(editQtyCount), editQtyUnit || 'un'),
            })
            toast.success(t('app.savedNamed', { name: editName.trim() }))
            setEditingItem(null)
          }}
          className="space-y-3"
        >
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('family.itemLabel')}</label>
            <Input value={editName} onChange={(e) => setEditName(e.target.value)} required />
          </div>
          {editQtyText ? (
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('family.qtyLabel')}</label>
              <Input value={editQtyText} onChange={(e) => setEditQtyText(e.target.value)} />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('family.qtyLabel')}</label>
                <Input type="number" min="1" step="1" value={editQtyCount} onChange={(e) => setEditQtyCount(e.target.value)} />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('family.unitLabel')}</label>
                <Input value={editQtyUnit} onChange={(e) => setEditQtyUnit(e.target.value)} />
              </div>
            </div>
          )}
          <ModalActions>
            <ModalCancelButton />
            <Button type="submit">{t('app.save')}</Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  )
}
