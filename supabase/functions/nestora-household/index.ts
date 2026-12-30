import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.121.0'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const dashboardWidgets = [
  { id: 'hero_net_worth', visible: true, order: 0 },
  { id: 'kpi_row', visible: true, order: 1 },
  { id: 'cash_flow', visible: true, order: 2 },
  { id: 'spending_breakdown', visible: true, order: 3 },
  { id: 'intelligence_highlights', visible: true, order: 4 },
  { id: 'goals_progress', visible: true, order: 5 },
  { id: 'upcoming_bills_events', visible: true, order: 6 },
  { id: 'document_alerts', visible: true, order: 7 },
  { id: 'recent_transactions', visible: true, order: 8 },
  { id: 'family_activity', visible: true, order: 9 },
]

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })
}

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function emptySnapshot(familyName: string, ownerName: string, email?: string) {
  const name = ownerName.trim() || familyName
  return {
    settings: {
      language: 'pt-BR',
      primaryCurrency: 'EUR',
      country: 'IE',
      billingMarket: 'IE',
      timezone: 'Europe/Dublin',
      theme: 'light',
      privacyMode: false,
      onboardingCompleted: false,
      familyName,
      activePeriod: '2026-12',
      notifications: {
        bills: true,
        documents: true,
        budgets: true,
        intelligence: true,
        familyEvents: true,
      },
      dashboardWidgets,
      currentPlan: 'free',
      billingCycle: 'monthly',
    },
    members: [
      {
        id: 'mem_owner',
        name,
        nickname: name.split(/\s+/)[0] || name,
        role: 'owner',
        relationship: 'partner',
        email,
        birthday: '',
        avatarColor: '#21483C',
        initials: initialsFromName(name),
        permissions: {
          viewFinances: true,
          editFinances: true,
          viewDocuments: true,
          uploadDocuments: true,
          viewEmergency: true,
          manageMembers: true,
        },
      },
    ],
    accounts: [],
    transactions: [],
    budgets: [],
    cashClosings: [],
    recurringExpenses: [],
    bankConnections: [],
    statementLines: [],
    subscriptions: [],
    debts: [],
    goals: [],
    documents: [],
    assets: [],
    insurances: [],
    inventory: [],
    maintenance: [],
    events: [],
    tasks: [],
    shopping: [],
    inbox: [],
    trustedContacts: [],
    emergencyChecklist: [],
    legacyItems: [],
    activity: [],
    insights: [],
    twinScenarios: [],
    tickets: [],
    auditLogs: [],
    featureFlags: [
      { key: 'document_intelligence_v2', label: 'Document Intelligence v2 (split view)', enabled: true },
      { key: 'family_twin_monte_carlo', label: 'Family Twin advanced resilience curve', enabled: true },
      { key: 'life_graph_export', label: 'Life Graph PNG/SVG export (beta)', enabled: false },
      { key: 'open_banking_sandbox', label: 'Open Banking sandbox preview', enabled: false },
      { key: 'digital_legacy_vault', label: 'Digital Legacy release prototype', enabled: true },
    ],
  }
}

function isBlankSnapshot(payload: unknown) {
  if (!payload || typeof payload !== 'object') return true
  const data = payload as Record<string, unknown>
  return !data.settings && !data.members && !data.accounts && !data.transactions
}

function isDemoSnapshot(payload: unknown) {
  if (!payload || typeof payload !== 'object') return false
  const data = payload as {
    settings?: { familyName?: string }
    members?: Array<{ id?: string; name?: string }>
  }
  const familyName = data.settings?.familyName || ''
  const members = data.members || []
  return (
    familyName.includes('Vasconcelos') ||
    members.some((member) => member.id === 'mem_rafael' || (member.name || '').includes('Vasconcelos'))
  )
}

function safeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'file'
}

function fileTypeFromName(name: string, mime: string): 'pdf' | 'image' | 'doc' {
  if (mime.startsWith('image/') || /\.(png|jpe?g|gif|webp)$/i.test(name)) return 'image'
  if (mime === 'application/pdf' || /\.pdf$/i.test(name)) return 'pdf'
  return 'doc'
}

async function withPreviewUrls(
  admin: ReturnType<typeof createClient>,
  payload: Record<string, unknown>
) {
  const documents = Array.isArray(payload.documents) ? payload.documents : []
  const nextDocs = []
  for (const item of documents) {
    const doc = item as { storagePath?: string; localPreviewUrl?: string }
    if (!doc.storagePath) {
      nextDocs.push(doc)
      continue
    }
    const { data } = await admin.storage.from('family-documents').createSignedUrl(doc.storagePath, 60 * 60)
    nextDocs.push({ ...doc, localPreviewUrl: data?.signedUrl || undefined })
  }
  return { ...payload, documents: nextDocs }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    const authHeader = req.headers.get('Authorization') ?? ''
    const url = Deno.env.get('SUPABASE_URL') ?? ''
    const anon = Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } })
    const admin = createClient(url, service)

    const { data: authData, error: authError } = await userClient.auth.getUser()
    const user = authData.user
    if (authError || !user) return json({ error: 'Unauthorized' }, 401)

    const { data: profile } = await admin
      .from('profiles')
      .select('full_name, email, is_super_admin')
      .eq('id', user.id)
      .maybeSingle()

    if (profile?.is_super_admin) return json({ error: 'Super Admin accounts do not have a family workspace' }, 403)

    const contentType = req.headers.get('content-type') || ''
    const isMultipart = contentType.includes('multipart/form-data')
    const form = isMultipart ? await req.formData() : null
    const body = req.method === 'GET'
      ? { action: 'load' }
      : isMultipart
        ? { action: String(form?.get('action') || 'uploadDocument') }
        : await req.json().catch(() => ({ action: 'load' }))
    const action = body.action || 'load'

    const { data: familyId, error: workspaceError } = await userClient.rpc('ensure_family_workspace')
    if (workspaceError || !familyId) return json({ error: workspaceError?.message || 'Could not open workspace' }, 400)

    const familyName = profile?.full_name || profile?.email || user.email || 'Família'
    const ownerName = profile?.full_name || familyName
    const email = profile?.email || user.email || undefined

    if (action === 'uploadDocument') {
      const file = form?.get('file')
      const documentId = String(form?.get('documentId') || '')
      if (!(file instanceof File) || !documentId) return json({ error: 'Document file is required' }, 400)
      if (file.size > 10 * 1024 * 1024) return json({ error: 'Document exceeds the 10 MB limit' }, 400)

      const storagePath = `${familyId}/${documentId}/${safeFileName(file.name)}`
      const bytes = new Uint8Array(await file.arrayBuffer())
      const { error: uploadError } = await admin.storage.from('family-documents').upload(storagePath, bytes, {
        contentType: file.type || 'application/octet-stream',
        upsert: true,
      })
      if (uploadError) return json({ error: uploadError.message }, 400)
      const { data: signed } = await admin.storage.from('family-documents').createSignedUrl(storagePath, 60 * 60)
      return json({
        documentId,
        storagePath,
        previewUrl: signed?.signedUrl || null,
        fileName: file.name,
        fileSizeKB: Math.max(1, Math.round(file.size / 1024)),
        fileType: fileTypeFromName(file.name, file.type),
      })
    }

    if (action === 'deleteDocumentFile') {
      const storagePath = String(body.storagePath || '')
      if (!storagePath.startsWith(`${familyId}/`)) return json({ error: 'Forbidden' }, 403)
      const { error: removeError } = await admin.storage.from('family-documents').remove([storagePath])
      if (removeError) return json({ error: removeError.message }, 400)
      return json({ deleted: true })
    }

    if (action === 'load') {
      const { data: snapshot, error: readError } = await admin
        .from('family_snapshots')
        .select('payload')
        .eq('family_id', familyId)
        .maybeSingle()
      if (readError) return json({ error: readError.message }, 400)

      let payload = snapshot?.payload
      if (isBlankSnapshot(payload) || isDemoSnapshot(payload)) {
        payload = emptySnapshot(familyName, ownerName, email)
        const { error: saveError } = await admin.from('family_snapshots').upsert({
          family_id: familyId,
          payload,
          updated_by: user.id,
          updated_at: new Date().toISOString(),
        })
        if (saveError) return json({ error: saveError.message }, 400)
        await admin.from('families').update({ name: familyName, updated_at: new Date().toISOString() }).eq('id', familyId)
      }

      const hydrated = await withPreviewUrls(admin, (payload || {}) as Record<string, unknown>)
      return json({ familyId, payload: hydrated })
    }

    if (action === 'save') {
      const payload = body.payload
      if (!payload || typeof payload !== 'object') return json({ error: 'Invalid household payload' }, 400)
      if (isDemoSnapshot(payload)) return json({ error: 'Demo household data cannot be saved to a real account' }, 400)

      const { data: membership } = await admin
        .from('family_memberships')
        .select('family_id')
        .eq('family_id', familyId)
        .eq('user_id', user.id)
        .maybeSingle()
      if (!membership) return json({ error: 'Forbidden' }, 403)

      const { error: saveError } = await admin.from('family_snapshots').upsert({
        family_id: familyId,
        payload,
        updated_by: user.id,
        updated_at: new Date().toISOString(),
      })
      if (saveError) return json({ error: saveError.message }, 400)

      const nextName = typeof payload.settings?.familyName === 'string' ? payload.settings.familyName.trim() : ''
      if (nextName) {
        await admin.from('families').update({ name: nextName, updated_at: new Date().toISOString() }).eq('id', familyId)
      }

      return json({ saved: true, familyId })
    }

    return json({ error: 'Unknown action' }, 400)
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Unexpected error' }, 500)
  }
})
