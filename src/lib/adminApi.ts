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

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Supabase is not configured')
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw error
  return data as T
}

export const adminApi = {
  overview: () => rpc<AdminOverviewStats>('admin_overview_stats'),
  listUsers: (search?: string, status?: string) =>
    rpc<AdminUserRow[]>('admin_list_users', {
      p_search: search || null,
      p_status: status && status !== 'all' ? status : null,
    }),
  getUser: (id: string) => rpc<AdminUserDetail>('admin_get_user', { p_user_id: id }),
  createUser: (email: string, password: string, fullName: string, confirm = true) =>
    rpc<AdminUserDetail>('admin_create_user', {
      p_email: email,
      p_password: password,
      p_full_name: fullName,
      p_confirm: confirm,
    }),
  updateUser: (id: string, fullName: string, email: string) =>
    rpc<AdminUserDetail>('admin_update_user', {
      p_user_id: id,
      p_full_name: fullName,
      p_email: email,
    }),
  setPassword: (id: string, password: string) =>
    rpc<AdminUserDetail>('admin_set_password', { p_user_id: id, p_password: password }),
  setBanned: (id: string, banned: boolean) =>
    rpc<AdminUserDetail>('admin_set_banned', { p_user_id: id, p_banned: banned }),
  confirmEmail: (id: string) => rpc<AdminUserDetail>('admin_confirm_email', { p_user_id: id }),
  deleteUser: (id: string) => rpc<{ deleted: boolean; id: string; email: string }>('admin_delete_user', { p_user_id: id }),
  listAudit: (limit = 40) => rpc<AdminAuditRow[]>('admin_list_audit', { p_limit: limit }),
}
