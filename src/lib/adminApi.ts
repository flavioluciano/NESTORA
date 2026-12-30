import { supabase } from '@/lib/supabase'

export type AdminUserStatus = 'active' | 'suspended' | 'unconfirmed' | 'super_admin'

export interface AdminUserRow {
  id: string
  email: string
  full_name: string
  is_super_admin: boolean
  confirmed: boolean
  banned: boolean
  status: AdminUserStatus
  created_at: string
  last_sign_in_at: string | null
  family_id: string | null
  family_name: string | null
  family_role: string | null
}

export interface AdminUserDetail extends AdminUserRow {
  banned_until: string | null
  memberships: Array<{
    family_id: string
    family_name: string
    role: string
    created_at: string
  }>
}

export interface AdminOverviewStats {
  total_users: number
  active_users: number
  suspended_users: number
  unconfirmed_users: number
  family_workspaces: number
  super_admins: number
}

export interface AdminAuditRow {
  id: string
  action: string
  actor_id: string | null
  actor_email: string | null
  target_user_id: string | null
  target_email: string | null
  details: Record<string, unknown>
  created_at: string
}

async function invokeAdmin<T>(body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('The family service is unavailable right now.')
  const { data, error } = await supabase.functions.invoke('nestora-admin', { body })
  if (error) throw error
  if (data?.error) throw new Error(String(data.error))
  return data.data as T
}

export const adminApi = {
  overview: () => invokeAdmin<AdminOverviewStats>({ action: 'overview' }),
  listUsers: (search?: string, status?: string) =>
    invokeAdmin<AdminUserRow[]>({
      action: 'list',
      search: search || null,
      status: status && status !== 'all' ? status : null,
    }),
  getUser: (id: string) => invokeAdmin<AdminUserDetail>({ action: 'get', userId: id }),
  createUser: (email: string, password: string, fullName: string, confirm = true) =>
    invokeAdmin<AdminUserDetail>({ action: 'create', email, password, fullName, confirm }),
  updateUser: (id: string, fullName: string, email: string) =>
    invokeAdmin<AdminUserDetail>({ action: 'update', userId: id, fullName, email }),
  setPassword: (id: string, password: string) =>
    invokeAdmin<AdminUserDetail>({ action: 'password', userId: id, password }),
  setBanned: (id: string, banned: boolean) =>
    invokeAdmin<AdminUserDetail>({ action: 'ban', userId: id, banned }),
  confirmEmail: (id: string) => invokeAdmin<AdminUserDetail>({ action: 'confirm', userId: id }),
  deleteUser: (id: string) =>
    invokeAdmin<{ deleted: boolean; id: string; email: string }>({ action: 'delete', userId: id }),
  listAudit: (limit = 40) => invokeAdmin<AdminAuditRow[]>({ action: 'audit', limit }),
}
