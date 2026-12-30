import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ArrowRight, Check, Inbox, Plus, X } from 'lucide-react'
import { Badge, Button, Card, Input, Modal, ModalActions, ModalCancelButton, PageHeader, Select } from '@/components/ui/primitives'
import { ItemActions } from '@/components/ui/ItemActions'
import type { InboxItem } from '@/types'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { APP_TODAY } from '@/lib/cashClosing'
import { formatRelativeTime } from '@/lib/format'

type InboxKind = 'receipt' | 'document' | 'note' | 'contract' | 'reminder'

function destinationFor(kind: InboxKind, t: (key: string) => string) {
  if (kind === 'receipt') return t('inbox.destTransactions')
  if (kind === 'document' || kind === 'contract') return t('inbox.destDocuments')
  return t('inbox.destTasks')
}

function asKind(kind: string): InboxKind {
  if (kind === 'receipt' || kind === 'document' || kind === 'note' || kind === 'contract' || kind === 'reminder') return kind
  if (kind === 'expense') return 'receipt'
  return 'note'
}

function routeFor(kind: InboxKind) {
  if (kind === 'receipt') return '/finances/transactions'
  if (kind === 'document' || kind === 'contract') return '/documents/intelligence'
  return '/family/tasks'
}

export function InboxPage() {
  const { t } = useTranslation()
  const { inbox, settings, members, addInboxItem, updateInboxItem, resolveInboxItem, deleteInboxItem, addTask } = useNestoraStore()
  const confirm = useConfirm()
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [kind, setKind] = useState<InboxKind>('receipt')
  const [editing, setEditing] = useState<InboxItem | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editKind, setEditKind] = useState<InboxKind>('receipt')

  const kindLabel = (value: string) => {
    if (value === 'receipt') return t('inbox.kindReceipt')
    if (value === 'document') return t('inbox.kindDocument')
    if (value === 'contract') return t('inbox.kindContract')
    if (value === 'reminder') return t('inbox.kindReminder')
    return t('inbox.kindNote')
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    addInboxItem({
      title: title.trim(),
      kind,
      createdAt: new Date().toISOString(),
      suggestedDestination: destinationFor(kind, t),
      status: 'pending',
    })
    setTitle('')
    toast.success(t('inbox.added'))
  }

  const pending = inbox.filter((i) => i.status === 'pending')
  const archived = inbox.filter((i) => i.status !== 'pending')

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('navGroups.overview')}
        title={t('nav.inbox')}
        description={t('inbox.subtitle')}
      />

      <Card className="p-4">
        <form onSubmit={handleAdd} className="flex flex-col gap-2.5 sm:flex-row">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('inbox.placeholder')} className="flex-1" />
          <Select value={kind} onChange={(e) => setKind(e.target.value as InboxKind)} className="sm:w-40">
            <option value="receipt">{t('inbox.kindReceipt')}</option>
            <option value="document">{t('inbox.kindDocument')}</option>
            <option value="contract">{t('inbox.kindContract')}</option>
            <option value="reminder">{t('inbox.kindReminder')}</option>
            <option value="note">{t('inbox.kindNote')}</option>
          </Select>
          <Button type="submit"><Plus className="h-4 w-4" />{t('inbox.capture')}</Button>
        </form>
      </Card>

      <div className="space-y-3">
        <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--muted-fg)]">
          {t('inbox.pending', { count: pending.length })}
        </h3>
        {pending.length === 0 ? (
          <Card className="p-8 text-center text-[13px] text-[var(--muted-fg)]">
            <Inbox className="mx-auto mb-2 h-6 w-6 opacity-50" />
            {t('inbox.empty')}
          </Card>
        ) : (
          pending.map((item) => {
            const place = destinationFor(asKind(item.kind), t)
            return (
              <Card key={item.id} className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="champagne">{kindLabel(item.kind)}</Badge>
                    <span className="text-[11px] text-[var(--muted-fg)]">{formatRelativeTime(item.createdAt, settings.language)}</span>
                  </div>
                  <p className="mt-1.5 text-[14px] font-semibold">{item.title}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[12px] text-[#21483C] dark:text-[#91AD9C]">
                    <ArrowRight className="h-3 w-3" /> {t('inbox.suggestion', { place })}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    onClick={() => {
                      const itemKind = asKind(item.kind)
                      if (itemKind === 'note' || itemKind === 'reminder') {
                        addTask({
                          title: item.title,
                          assigneeId: members[0]?.id || '',
                          dueDate: APP_TODAY,
                          priority: 'medium',
                          status: 'todo',
                          category: itemKind === 'reminder' ? t('inbox.kindReminder') : t('inbox.kindNote'),
                        })
                      }
                      resolveInboxItem(item.id, 'processed')
                      toast.success(t('inbox.organizedIn', { place }))
                      navigate(routeFor(itemKind))
                    }}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {t('inbox.organize')}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      const ok = await confirm({
                        message: t('app.confirmDismissNamed', { name: item.title }),
                        tone: 'danger',
                      })
                      if (!ok) return
                      resolveInboxItem(item.id, 'dismissed')
                    }}
                    aria-label={t('app.delete')}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                  <ItemActions
                    name={item.title}
                    onEdit={() => {
                      setEditing(item)
                      setEditTitle(item.title)
                      setEditKind(asKind(item.kind))
                    }}
                    onDelete={() => {
                      deleteInboxItem(item.id)
                      toast.success(t('app.deletedNamed', { name: item.title }))
                    }}
                  />
                </div>
              </Card>
            )
          })
        )}
      </div>

      {archived.length > 0 && (
        <div className="space-y-2 opacity-75">
          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--muted-fg)]">
            {t('inbox.processed', { count: archived.length })}
          </h3>
          {archived.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-xl border border-[var(--border)] px-4 py-2.5 text-[13px]">
              <span className="line-through text-[var(--muted-fg)]">{item.title}</span>
              <div className="flex items-center gap-2">
                <Badge variant="default">{t(`status.${item.status}`)}</Badge>
                <ItemActions
                  name={item.title}
                  onEdit={() => {
                    setEditing(item)
                    setEditTitle(item.title)
                    setEditKind(asKind(item.kind))
                  }}
                  onDelete={() => {
                    deleteInboxItem(item.id)
                    toast.success(t('app.deletedNamed', { name: item.title }))
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={t('app.edit')}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!editing || !editTitle.trim()) return
            updateInboxItem(editing.id, {
              title: editTitle.trim(),
              kind: editKind,
              suggestedDestination: destinationFor(editKind, t),
            })
            toast.success(t('app.savedNamed', { name: editTitle.trim() }))
            setEditing(null)
          }}
          className="space-y-3"
        >
          <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required />
          <Select value={editKind} onChange={(e) => setEditKind(e.target.value as InboxKind)}>
            <option value="receipt">{t('inbox.kindReceipt')}</option>
            <option value="document">{t('inbox.kindDocument')}</option>
            <option value="contract">{t('inbox.kindContract')}</option>
            <option value="reminder">{t('inbox.kindReminder')}</option>
            <option value="note">{t('inbox.kindNote')}</option>
          </Select>
          <ModalActions>
            <ModalCancelButton />
            <Button type="submit">{t('app.save')}</Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  )
}
