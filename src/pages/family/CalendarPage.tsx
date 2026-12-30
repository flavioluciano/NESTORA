import React, { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Badge, Button, Card, Input, MemberAvatar, Modal, ModalActions, ModalCancelButton, Money, PageHeader, Select } from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { ItemActions } from '@/components/ui/ItemActions'
import { APP_TODAY } from '@/lib/cashClosing'
import { formatDate, formatPeriodLabel } from '@/lib/format'
import type { CalendarEvent } from '@/types'

const TYPE_COLOR: Record<CalendarEvent['type'], string> = {
  bill: '#21483C',
  document: '#B57F35',
  birthday: '#C5A476',
  appointment: '#3B6478',
  task: '#91AD9C',
  renewal: '#9E7E50',
  holiday: '#2C6E58',
  goal: '#21483C',
  maintenance: '#6B7770',
}

function shiftMonth(period: string, delta: number) {
  const [year, month] = period.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1 + delta, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

function buildMonthDays(period: string) {
  const [year, month] = period.split('-').map(Number)
  const first = new Date(Date.UTC(year, month - 1, 1))
  const mondayBased = (first.getUTCDay() + 6) % 7
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const blanks = Array.from({ length: mondayBased }, () => null)
  const days = Array.from({ length: daysInMonth }, (_, i) => `${period}-${String(i + 1).padStart(2, '0')}`)
  return [...blanks, ...days]
}

export function CalendarPage() {
  const { t } = useTranslation()
  const { settings, events, members, addEvent, updateEvent, deleteEvent } = useNestoraStore()
  const [view, setView] = useState<'month' | 'agenda'>('month')
  const [memberFilter, setMemberFilter] = useState('all')
  const [month, setMonth] = useState(APP_TODAY.slice(0, 7))
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<CalendarEvent | null>(null)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(APP_TODAY)
  const [type, setType] = useState<CalendarEvent['type']>('appointment')
  const [memberId, setMemberId] = useState(members[0]?.id || '')

  const filtered = useMemo(
    () =>
      events
        .filter((e) => memberFilter === 'all' || e.memberIds.includes(memberFilter))
        .sort((a, b) => (a.date > b.date ? 1 : -1)),
    [events, memberFilter]
  )

  const monthDays = useMemo(() => buildMonthDays(month), [month])
  const weekdays = [
    t('family.weekdayMon'),
    t('family.weekdayTue'),
    t('family.weekdayWed'),
    t('family.weekdayThu'),
    t('family.weekdayFri'),
    t('family.weekdaySat'),
    t('family.weekdaySun'),
  ]

  const typeLabel = (value: CalendarEvent['type']) => {
    if (value === 'appointment') return t('family.eventAppointment')
    if (value === 'birthday') return t('family.eventBirthday')
    if (value === 'bill') return t('family.eventBill')
    if (value === 'document') return t('family.eventDocument')
    if (value === 'holiday') return t('family.eventHoliday')
    return value
  }

  const resetForm = () => {
    setEditing(null)
    setTitle('')
    setDate(APP_TODAY)
    setType('appointment')
    setMemberId(members[0]?.id || '')
  }

  const openCreate = () => {
    resetForm()
    setOpen(true)
  }

  const openEdit = (event: CalendarEvent) => {
    setEditing(event)
    setTitle(event.title)
    setDate(event.date)
    setType(event.type)
    setMemberId(event.memberIds[0] || members[0]?.id || '')
    setOpen(true)
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    if (editing) {
      updateEvent(editing.id, {
        title: title.trim(),
        date,
        type,
        memberIds: [memberId],
      })
      toast.success(t('app.savedNamed', { name: title.trim() }))
    } else {
      addEvent({
        title: title.trim(),
        date,
        type,
        memberIds: [memberId],
        recurrence: 'none',
      })
      toast.success(t('family.eventAdded'))
    }
    setOpen(false)
    resetForm()
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('navGroups.family')}
        title={t('nav.calendar')}
        description={t('family.calendarSub')}
        actions={
          <>
            <Select value={memberFilter} onChange={(e) => setMemberFilter(e.target.value)} className="w-auto">
              <option value="all">{t('app.all')} ({t('nav.members')})</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.nickname}</option>)}
            </Select>
            <div className="flex rounded-xl border border-[var(--border)] bg-[var(--card)] p-0.5">
              <button onClick={() => setView('month')} className={`rounded-lg px-2.5 py-1 text-[12px] font-medium cursor-pointer ${view === 'month' ? 'bg-[#21483C] text-[#F7F5EF]' : 'text-[var(--muted-fg)]'}`}>{t('family.monthView')}</button>
              <button onClick={() => setView('agenda')} className={`rounded-lg px-2.5 py-1 text-[12px] font-medium cursor-pointer ${view === 'agenda' ? 'bg-[#21483C] text-[#F7F5EF]' : 'text-[var(--muted-fg)]'}`}>{t('family.agendaView')}</button>
            </div>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              {t('family.newEvent')}
            </Button>
          </>
        }
      />

      {view === 'month' ? (
        <Card className="p-4 overflow-x-auto">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMonth((current) => shiftMonth(current, -1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted-fg)] hover:bg-[var(--muted)] cursor-pointer"
                aria-label={t('family.prevMonth')}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <h3 className="text-[16px] font-semibold">{formatPeriodLabel(month, settings.language, settings.timezone)}</h3>
              <button
                type="button"
                onClick={() => setMonth((current) => shiftMonth(current, 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted-fg)] hover:bg-[var(--muted)] cursor-pointer"
                aria-label={t('family.nextMonth')}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <span className="text-[12px] text-[var(--muted-fg)]">{t('family.timezoneLabel', { zone: settings.timezone })}</span>
          </div>
          <div className="min-w-[680px]">
            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-fg)] mb-2">
              {weekdays.map((d) => <div key={d}>{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {monthDays.map((day, idx) => {
                if (!day) return <div key={`b_${idx}`} className="h-24 rounded-xl bg-[var(--muted)]/25" />
                const dayEvents = filtered.filter((e) => e.date === day)
                const isToday = day === APP_TODAY
                return (
                  <div
                    key={day}
                    className={`h-24 rounded-xl border p-1.5 overflow-hidden ${isToday ? 'border-[#21483C] bg-[#21483C]/8' : 'border-[var(--border)] bg-[var(--card)]'}`}
                  >
                    <span className={`text-[11px] font-semibold tabular-nums ${isToday ? 'text-[#21483C] dark:text-[#91AD9C]' : 'text-[var(--muted-fg)]'}`}>
                      {Number(day.slice(-2))}
                    </span>
                    <div className="mt-1 space-y-1">
                      {dayEvents.map((ev) => (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => openEdit(ev)}
                          className="block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-medium text-[#F7F5EF] cursor-pointer"
                          style={{ backgroundColor: TYPE_COLOR[ev.type] }}
                          title={ev.title}
                        >
                          {ev.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((ev) => (
            <Card key={ev.id} className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#F7F5EF]"
                  style={{ backgroundColor: TYPE_COLOR[ev.type] }}
                >
                  <CalendarDays className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-[14px] truncate">{ev.title}</p>
                  <p className="text-[12px] text-[var(--muted-fg)]">
                    {formatDate(ev.date, settings.language, settings.timezone, 'long')}
                    {ev.time ? ` · ${ev.time}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="hidden sm:flex -space-x-1.5">
                  {ev.memberIds.map((id) => {
                    const m = members.find((x) => x.id === id)
                    return m ? <MemberAvatar key={id} initials={m.initials} color={m.avatarColor} size="xs" /> : null
                  })}
                </div>
                {ev.amount && ev.currency ? (
                  <span className="font-semibold text-[13.5px] tabular-nums"><Money amount={ev.amount} currency={ev.currency} /></span>
                ) : (
                  <Badge variant="outline">{typeLabel(ev.type)}</Badge>
                )}
                <ItemActions
                  name={ev.title}
                  onEdit={() => openEdit(ev)}
                  onDelete={() => {
                    deleteEvent(ev.id)
                    toast.success(t('app.deletedNamed', { name: ev.title }))
                  }}
                />
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => { setOpen(false); resetForm() }} title={editing ? t('app.edit') : t('family.newEvent')}>
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('family.titleLabel')}</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.date')}</label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('app.type')}</label>
              <Select value={type} onChange={(e) => setType(e.target.value as CalendarEvent['type'])}>
                <option value="appointment">{t('family.eventAppointment')}</option>
                <option value="birthday">{t('family.eventBirthday')}</option>
                <option value="bill">{t('family.eventBill')}</option>
                <option value="document">{t('family.eventDocument')}</option>
                <option value="holiday">{t('family.eventHoliday')}</option>
              </Select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('nav.members')}</label>
            <Select value={memberId} onChange={(e) => setMemberId(e.target.value)}>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </Select>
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
