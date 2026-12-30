import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Plus, Shield } from 'lucide-react'
import { ItemActions } from '@/components/ui/ItemActions'
import type { FamilyMember } from '@/types'
import {
  Badge,
  Button,
  Card,
  DemoBanner,
  Input,
  MemberAvatar,
  Modal,
  ModalActions,
  ModalCancelButton,
  Money,
  PageHeader,
  Select,
} from '@/components/ui/primitives'
import { useNestoraStore } from '@/store/useNestoraStore'
import { formatDate } from '@/lib/format'
import type { MemberPermissions, MemberRole } from '@/types'

const PERM_LABELS: { key: keyof MemberPermissions; labelPt: string; labelEn: string }[] = [
  { key: 'viewFinances', labelPt: 'Ver finanças', labelEn: 'View finances' },
  { key: 'editFinances', labelPt: 'Editar finanças', labelEn: 'Edit finances' },
  { key: 'viewDocuments', labelPt: 'Ver documentos', labelEn: 'View documents' },
  { key: 'uploadDocuments', labelPt: 'Enviar documentos', labelEn: 'Upload documents' },
  { key: 'viewEmergency', labelPt: 'Plano de emergência', labelEn: 'Emergency plan' },
  { key: 'manageMembers', labelPt: 'Gerenciar membros', labelEn: 'Manage members' },
]

export function MembersPage() {
  const { t } = useTranslation()
  const { members, settings, documents, tasks, addMember, updateMember, updateMemberPermissions, deleteMember } = useNestoraStore()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<FamilyMember | null>(null)
  const [name, setName] = useState('')
  const [role, setRole] = useState<MemberRole>('adult')
  const [birthday, setBirthday] = useState('1994-05-10')
  const [occupation, setOccupation] = useState('')

  const resetForm = () => {
    setEditing(null)
    setName('')
    setRole('adult')
    setBirthday('1994-05-10')
    setOccupation('')
  }

  const openCreate = () => {
    resetForm()
    setOpen(true)
  }

  const openEdit = (member: FamilyMember) => {
    setEditing(member)
    setName(member.name)
    setRole(member.role)
    setBirthday(member.birthday)
    setOccupation(member.occupation || '')
    setOpen(true)
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const parts = name.trim().split(' ')
    const initials = ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase() || 'FM'
    if (editing) {
      updateMember(editing.id, {
        name: name.trim(),
        nickname: parts[0],
        role: editing.role === 'owner' ? 'owner' : role,
        relationship: role === 'child' ? 'child' : editing.relationship,
        birthday,
        occupation: occupation || undefined,
        initials,
      })
      toast.success(t('app.savedNamed', { name: name.trim() }))
    } else {
      addMember({
        name: name.trim(),
        nickname: parts[0],
        role,
        relationship: role === 'child' ? 'child' : 'family',
        birthday,
        occupation: occupation || undefined,
        avatarColor: ['#21483C', '#C5A476', '#3B6478', '#6B8A7A'][members.length % 4],
        initials,
        permissions: {
          viewFinances: role !== 'child',
          editFinances: role === 'owner' || role === 'admin',
          viewDocuments: role !== 'child',
          uploadDocuments: role !== 'child' && role !== 'restricted',
          viewEmergency: role !== 'child',
          manageMembers: role === 'owner' || role === 'admin',
        },
      })
      toast.success(`${name.trim()} adicionado!`)
    }
    setOpen(false)
    resetForm()
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={t('navGroups.family')}
        title={t('nav.members')}
        description="Perfis familiares, responsabilidades e matriz visual de permissões de acesso."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Adicionar membro
          </Button>
        }
      />

      <DemoBanner text={t('app.prototypeBoundary')} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {members.map((m) => {
          const docCount = documents.filter((d) => d.memberId === m.id).length
          const taskCount = tasks.filter((tk) => tk.assigneeId === m.id && tk.status !== 'done').length
          return (
            <Card key={m.id} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <MemberAvatar initials={m.initials} color={m.avatarColor} size="lg" />
                  <div>
                    <h3 className="text-[16px] font-semibold">{m.name}</h3>
                    <p className="text-[12.5px] text-[var(--muted-fg)]">
                      {m.occupation || t(`roles.${m.role}`)} · {formatDate(m.birthday, settings.language, settings.timezone, 'dayMonth')}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <Badge variant={m.role === 'owner' ? 'forest' : m.role === 'admin' ? 'champagne' : 'default'}>
                        {t(`roles.${m.role}`)}
                      </Badge>
                      <span className="text-[11px] text-[var(--muted-fg)]">{docCount} docs · {taskCount} tarefas</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  {m.monthlyIncome && m.incomeCurrency && (
                    <div className="text-right">
                      <p className="text-[10.5px] text-[var(--muted-fg)]">Renda mensal</p>
                      <p className="text-[14px] font-semibold text-[#2C6E58] dark:text-[#7CD0B0]">
                        <Money amount={m.monthlyIncome} currency={m.incomeCurrency} decimals={0} />
                      </p>
                    </div>
                  )}
                  <ItemActions
                    name={m.name}
                    onEdit={() => openEdit(m)}
                    onDelete={() => {
                      const ok = deleteMember(m.id)
                      if (!ok) {
                        toast.error(t('app.cannotDeleteOwner'))
                        return
                      }
                      toast.success(t('app.deletedNamed', { name: m.name }))
                    }}
                  />
                </div>
              </div>

              <div className="border-t border-[var(--border)] pt-3">
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-fg)]">
                  <Shield className="h-3 w-3 text-[#C5A476]" />
                  Permissões (demonstrativo)
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {PERM_LABELS.map((perm) => (
                    <label key={perm.key} className="flex items-center gap-2 text-[12px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={m.permissions[perm.key]}
                        onChange={(e) =>
                          updateMemberPermissions(m.id, { [perm.key]: e.target.checked })
                        }
                        className="h-3.5 w-3.5 accent-[#21483C]"
                      />
                      <span>{settings.language === 'pt-BR' ? perm.labelPt : perm.labelEn}</span>
                    </label>
                  ))}
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      <Modal open={open} onClose={() => { setOpen(false); resetForm() }} title={editing ? t('app.edit') : 'Novo membro da família'}>
        <form onSubmit={handleAdd} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">Nome completo</label>
            <Input value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">Perfil</label>
              <Select value={role} onChange={(e) => setRole(e.target.value as MemberRole)} disabled={editing?.role === 'owner'}>
                {editing?.role === 'owner' && <option value="owner">{t('roles.owner')}</option>}
                <option value="admin">{t('roles.admin')}</option>
                <option value="adult">{t('roles.adult')}</option>
                <option value="restricted">{t('roles.restricted')}</option>
                <option value="child">{t('roles.child')}</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">Nascimento</label>
              <Input type="date" value={birthday} onChange={(e) => setBirthday(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">Ocupação / Escola</label>
            <Input value={occupation} onChange={(e) => setOccupation(e.target.value)} />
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
