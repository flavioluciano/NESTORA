import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  Ban,
  CheckCircle2,
  KeyRound,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  PageHeader,
  Select,
} from '@/components/ui/primitives'
import { Modal, ModalActions, ModalCancelButton } from '@/components/ui/Modal'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { useNestoraStore } from '@/store/useNestoraStore'
import { formatDate } from '@/lib/format'
import {
  adminApi,
  type AdminAuditRow,
  type AdminOverviewStats,
  type AdminUserDetail,
  type AdminUserRow,
  type AdminUserStatus,
} from '@/lib/adminApi'

type ModalMode = 'create' | 'edit' | 'password' | null

function statusVariant(status: AdminUserStatus) {
  if (status === 'active') return 'success' as const
  if (status === 'suspended') return 'danger' as const
  if (status === 'unconfirmed') return 'warning' as const
  return 'forest' as const
}

export function SuperAdminPage() {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const { settings } = useNestoraStore()
  const locale = settings.language
  const timezone = settings.timezone

  const [stats, setStats] = useState<AdminOverviewStats | null>(null)
  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [audit, setAudit] = useState<AdminAuditRow[]>([])
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<AdminUserDetail | null>(null)
  const [modal, setModal] = useState<ModalMode>(null)
  const [busy, setBusy] = useState(false)
  const [formName, setFormName] = useState('')
  const [formEmail, setFormEmail] = useState('')
  const [formPassword, setFormPassword] = useState('')
  const [formConfirm, setFormConfirm] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [nextStats, nextUsers, nextAudit] = await Promise.all([
        adminApi.overview(),
        adminApi.listUsers(search, status),
        adminApi.listAudit(30),
      ])
      setStats(nextStats)
      setUsers(nextUsers)
      setAudit(nextAudit)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('admin.loadError'))
    } finally {
      setLoading(false)
    }
  }, [search, status, t])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load()
    }, 180)
    return () => window.clearTimeout(timer)
  }, [load])

  const familyUsers = useMemo(() => users.filter((user) => !user.is_super_admin), [users])

  const openCreate = () => {
    setFormName('')
    setFormEmail('')
    setFormPassword('')
    setFormConfirm(true)
    setModal('create')
  }

  const openEdit = (user: AdminUserDetail) => {
    setFormName(user.full_name)
    setFormEmail(user.email)
    setModal('edit')
  }

  const openPassword = () => {
    setFormPassword('')
    setModal('password')
  }

  const refreshSelected = async (id: string) => {
    const detail = await adminApi.getUser(id)
    setSelected(detail)
    await load()
  }

  const submitModal = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    try {
      if (modal === 'create') {
        if (!formEmail.trim() || formPassword.length < 6) {
          toast.error(t('admin.invalidCreate'))
          return
        }
        const created = await adminApi.createUser(formEmail.trim(), formPassword, formName.trim() || formEmail.trim(), formConfirm)
        toast.success(t('admin.created', { email: created.email }))
        setModal(null)
        setSelected(created)
        await load()
      } else if (modal === 'edit' && selected) {
        const updated = await adminApi.updateUser(selected.id, formName.trim(), formEmail.trim())
        toast.success(t('admin.updated', { email: updated.email }))
        setModal(null)
        setSelected(updated)
        await load()
      } else if (modal === 'password' && selected) {
        if (formPassword.length < 6) {
          toast.error(t('admin.invalidPassword'))
          return
        }
        await adminApi.setPassword(selected.id, formPassword)
        toast.success(t('admin.passwordUpdated', { email: selected.email }))
        setModal(null)
        await refreshSelected(selected.id)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('admin.actionError'))
    } finally {
      setBusy(false)
    }
  }

  const selectUser = async (id: string) => {
    try {
      setSelected(await adminApi.getUser(id))
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('admin.loadError'))
    }
  }

  const toggleBan = async () => {
    if (!selected || selected.is_super_admin) return
    const suspending = !selected.banned
    const ok = await confirm({
      title: t('app.confirmTitle'),
      message: suspending
        ? t('admin.confirmSuspend', { email: selected.email })
        : t('admin.confirmReactivate', { email: selected.email }),
      confirmLabel: suspending ? t('admin.suspend') : t('admin.reactivate'),
      tone: suspending ? 'danger' : 'default',
    })
    if (!ok) return
    try {
      const updated = await adminApi.setBanned(selected.id, suspending)
      setSelected(updated)
      toast.success(suspending ? t('admin.suspended', { email: selected.email }) : t('admin.reactivated', { email: selected.email }))
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('admin.actionError'))
    }
  }

  const confirmEmail = async () => {
    if (!selected || selected.confirmed) return
    try {
      const updated = await adminApi.confirmEmail(selected.id)
      setSelected(updated)
      toast.success(t('admin.emailConfirmed', { email: selected.email }))
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('admin.actionError'))
    }
  }

  const deleteUser = async () => {
    if (!selected || selected.is_super_admin) return
    const ok = await confirm({
      title: t('app.confirmTitle'),
      message: t('admin.confirmDelete', { email: selected.email }),
      confirmLabel: t('admin.deleteUser'),
      tone: 'danger',
    })
    if (!ok) return
    try {
      await adminApi.deleteUser(selected.id)
      toast.success(t('admin.deleted', { email: selected.email }))
      setSelected(null)
      await load()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('admin.actionError'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t('admin.eyebrow')}
        title={t('admin.title')}
        description={t('admin.subtitle')}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => void load()}>
              <RefreshCw className="h-4 w-4" />
              {t('admin.refresh')}
            </Button>
            <Button size="sm" onClick={openCreate}>
              <Plus className="h-4 w-4" />
              {t('admin.createUser')}
            </Button>
          </>
        }
      />

      <div className="rounded-2xl border border-[#21483C]/15 bg-[#21483C]/6 px-4 py-3 text-[12.5px] leading-relaxed text-[var(--fg)] dark:bg-[#91AD9C]/10">
        {t('admin.privacyNotice')}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: t('admin.statUsers'), value: stats?.total_users ?? '—' },
          { label: t('admin.statActive'), value: stats?.active_users ?? '—' },
          { label: t('admin.statSuspended'), value: stats?.suspended_users ?? '—' },
          { label: t('admin.statFamilies'), value: stats?.family_workspaces ?? '—' },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-[11.5px] text-[var(--muted-fg)]">{item.label}</p>
            <p className="mt-1 text-[24px] font-semibold tabular-nums">{item.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader>
            <div>
              <CardTitle>{t('admin.directoryTitle')}</CardTitle>
              <CardDescription>{t('admin.directorySubtitle')}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[var(--muted-fg)]" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t('admin.searchPlaceholder')}
                  className="pl-9"
                />
              </div>
              <Select value={status} onChange={(event) => setStatus(event.target.value)} className="sm:w-48">
                <option value="all">{t('admin.filterAll')}</option>
                <option value="active">{t('admin.status.active')}</option>
                <option value="suspended">{t('admin.status.suspended')}</option>
                <option value="unconfirmed">{t('admin.status.unconfirmed')}</option>
                <option value="super_admin">{t('admin.status.super_admin')}</option>
              </Select>
            </div>

            {loading ? (
              <p className="py-8 text-center text-[13px] text-[var(--muted-fg)]">{t('admin.loading')}</p>
            ) : users.length === 0 ? (
              <EmptyState icon={Users} title={t('admin.emptyTitle')} description={t('admin.emptyDesc')} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-[12.5px]">
                  <thead className="text-[11px] uppercase tracking-[0.08em] text-[var(--muted-fg)]">
                    <tr className="border-b border-[var(--border)]">
                      <th className="px-2 py-2 font-semibold">{t('admin.colUser')}</th>
                      <th className="px-2 py-2 font-semibold">{t('admin.colStatus')}</th>
                      <th className="px-2 py-2 font-semibold">{t('admin.colFamily')}</th>
                      <th className="px-2 py-2 font-semibold">{t('admin.colLastSignIn')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr
                        key={user.id}
                        className={`cursor-pointer border-b border-[var(--border)]/70 hover:bg-[var(--muted)]/60 ${
                          selected?.id === user.id ? 'bg-[var(--muted)]/80' : ''
                        }`}
                        onClick={() => void selectUser(user.id)}
                      >
                        <td className="px-2 py-3">
                          <p className="font-medium">{user.full_name || user.email}</p>
                          <p className="text-[11.5px] text-[var(--muted-fg)]">{user.email}</p>
                        </td>
                        <td className="px-2 py-3">
                          <Badge variant={statusVariant(user.status)}>{t(`admin.status.${user.status}`)}</Badge>
                        </td>
                        <td className="px-2 py-3 text-[var(--muted-fg)]">
                          {user.is_super_admin ? t('admin.platformAccount') : user.family_name || t('admin.noFamilyYet')}
                        </td>
                        <td className="px-2 py-3 text-[var(--muted-fg)]">
                          {user.last_sign_in_at
                            ? formatDate(user.last_sign_in_at, locale, timezone, 'short')
                            : t('admin.neverSignedIn')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="text-[11.5px] text-[var(--muted-fg)]">
              {t('admin.familyUserCount', { count: familyUsers.length })}
            </p>
          </CardContent>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader>
            <div>
              <CardTitle>{t('admin.detailTitle')}</CardTitle>
              <CardDescription>{t('admin.detailSubtitle')}</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {!selected ? (
              <EmptyState icon={UserRound} title={t('admin.selectTitle')} description={t('admin.selectDesc')} />
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[16px] font-semibold">{selected.full_name || selected.email}</p>
                    <p className="text-[12.5px] text-[var(--muted-fg)]">{selected.email}</p>
                  </div>
                  <Badge variant={statusVariant(selected.status)}>{t(`admin.status.${selected.status}`)}</Badge>
                </div>

                <dl className="grid grid-cols-2 gap-3 text-[12.5px]">
                  <div>
                    <dt className="text-[var(--muted-fg)]">{t('admin.createdAt')}</dt>
                    <dd className="font-medium">{formatDate(selected.created_at, locale, timezone, 'short')}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--muted-fg)]">{t('admin.colLastSignIn')}</dt>
                    <dd className="font-medium">
                      {selected.last_sign_in_at
                        ? formatDate(selected.last_sign_in_at, locale, timezone, 'short')
                        : t('admin.neverSignedIn')}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[var(--muted-fg)]">{t('admin.colFamily')}</dt>
                    <dd className="font-medium">
                      {selected.is_super_admin
                        ? t('admin.platformAccount')
                        : selected.memberships[0]
                          ? `${selected.memberships[0].family_name} · ${selected.memberships[0].role}`
                          : t('admin.noFamilyYet')}
                    </dd>
                  </div>
                </dl>

                {selected.is_super_admin ? (
                  <p className="rounded-xl bg-[var(--muted)] px-3 py-2 text-[12.5px] text-[var(--muted-fg)]">
                    {t('admin.superAdminLocked')}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEdit(selected)}>
                      <Pencil className="h-3.5 w-3.5" />
                      {t('admin.editUser')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={openPassword}>
                      <KeyRound className="h-3.5 w-3.5" />
                      {t('admin.setPassword')}
                    </Button>
                    {!selected.confirmed && (
                      <Button size="sm" variant="outline" onClick={() => void confirmEmail()}>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t('admin.confirmEmail')}
                      </Button>
                    )}
                    <Button size="sm" variant="outline" onClick={() => void toggleBan()}>
                      <Ban className="h-3.5 w-3.5" />
                      {selected.banned ? t('admin.reactivate') : t('admin.suspend')}
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => void deleteUser()}>
                      <Trash2 className="h-3.5 w-3.5" />
                      {t('admin.deleteUser')}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#2C6E58]" />
            <div>
              <CardTitle>{t('admin.auditTitle')}</CardTitle>
              <CardDescription>{t('admin.auditSubtitle')}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {audit.length === 0 ? (
            <p className="text-[12.5px] text-[var(--muted-fg)]">{t('admin.auditEmpty')}</p>
          ) : (
            audit.map((entry) => (
              <div key={entry.id} className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border)] p-3 text-[12px]">
                <div>
                  <p className="font-medium">{t(`admin.actions.${entry.action}`, { defaultValue: entry.action })}</p>
                  <p className="text-[11px] text-[var(--muted-fg)]">
                    {entry.actor_email || t('admin.systemActor')} · {entry.target_email || '—'} ·{' '}
                    {formatDate(entry.created_at, locale, timezone, 'short')}
                  </p>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Modal
        open={modal !== null}
        onClose={() => setModal(null)}
        title={
          modal === 'create' ? t('admin.createUser') : modal === 'edit' ? t('admin.editUser') : t('admin.setPassword')
        }
        subtitle={modal === 'create' ? t('admin.createSubtitle') : selected?.email}
      >
        <form className="space-y-3 pb-4" onSubmit={(event) => void submitModal(event)}>
          {modal !== 'password' && (
            <>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('auth.fullName')}</label>
                <Input value={formName} onChange={(event) => setFormName(event.target.value)} autoComplete="name" />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('auth.email')}</label>
                <Input
                  type="email"
                  value={formEmail}
                  onChange={(event) => setFormEmail(event.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
            </>
          )}
          {modal !== 'edit' && (
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--muted-fg)]">{t('auth.password')}</label>
              <Input
                type="password"
                value={formPassword}
                onChange={(event) => setFormPassword(event.target.value)}
                autoComplete="new-password"
                minLength={6}
                required
              />
            </div>
          )}
          {modal === 'create' && (
            <label className="flex items-center gap-2 text-[12.5px]">
              <input
                type="checkbox"
                checked={formConfirm}
                onChange={(event) => setFormConfirm(event.target.checked)}
                className="h-4 w-4 accent-[#21483C]"
              />
              {t('admin.confirmOnCreate')}
            </label>
          )}
          <ModalActions>
            <ModalCancelButton />
            <Button type="submit" disabled={busy}>
              {busy ? t('auth.working') : t('admin.save')}
            </Button>
          </ModalActions>
        </form>
      </Modal>
    </div>
  )
}
