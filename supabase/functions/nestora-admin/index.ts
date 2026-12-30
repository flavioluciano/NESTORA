import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.121.0'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}

const READ_ACTIONS = new Set(['overview', 'list', 'get', 'audit'])
const WRITE_ACTIONS = new Set(['create', 'update', 'password', 'ban', 'confirm', 'delete'])

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    const authHeader = req.headers.get('Authorization') ?? ''
    const url = Deno.env.get('SUPABASE_URL') ?? ''
    const anon = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } })

    const { data: authData, error: authError } = await userClient.auth.getUser()
    if (authError || !authData.user) return json({ error: 'Unauthorized' }, 401)

    const { data: isAdmin, error: adminError } = await userClient.rpc('is_super_admin')
    if (adminError || !isAdmin) return json({ error: 'Only the system Super Admin can manage user accounts' }, 403)

    const body = await req.json().catch(() => ({}))
    const action = String(body.action || '')
    if (!READ_ACTIONS.has(action) && !WRITE_ACTIONS.has(action)) {
      return json({ error: 'Unknown action' }, 400)
    }

    let rpcName = ''
    let args: Record<string, unknown> = {}

    if (action === 'overview') rpcName = 'admin_overview_stats'
    if (action === 'list') {
      rpcName = 'admin_list_users'
      args = { p_search: body.search ?? null, p_status: body.status ?? null }
    }
    if (action === 'get') {
      rpcName = 'admin_get_user'
      args = { p_user_id: body.userId }
    }
    if (action === 'audit') {
      rpcName = 'admin_list_audit'
      args = { p_limit: body.limit ?? 40 }
    }
    if (action === 'create') {
      rpcName = 'admin_create_user'
      args = {
        p_email: body.email,
        p_password: body.password,
        p_full_name: body.fullName,
        p_confirm: body.confirm ?? true,
      }
    }
    if (action === 'update') {
      rpcName = 'admin_update_user'
      args = { p_user_id: body.userId, p_full_name: body.fullName, p_email: body.email }
    }
    if (action === 'password') {
      rpcName = 'admin_set_password'
      args = { p_user_id: body.userId, p_password: body.password }
    }
    if (action === 'ban') {
      rpcName = 'admin_set_banned'
      args = { p_user_id: body.userId, p_banned: body.banned }
    }
    if (action === 'confirm') {
      rpcName = 'admin_confirm_email'
      args = { p_user_id: body.userId }
    }
    if (action === 'delete') {
      rpcName = 'admin_delete_user'
      args = { p_user_id: body.userId }
    }

    const { data, error } = await userClient.rpc(rpcName, args)
    if (error) return json({ error: error.message }, 400)
    return json({ data })
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Unexpected error' }, 500)
  }
})
