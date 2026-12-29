import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { toast } from 'sonner'
import i18n from '@/i18n'
import { applyHouseholdSnapshot, captureHouseholdSnapshot, isHouseholdSnapshot } from '@/lib/householdSnapshot'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { useNestoraStore } from '@/store/useNestoraStore'

type SyncStatus = 'idle' | 'loading' | 'saving' | 'saved' | 'error'

interface AuthContextValue {
  configured: boolean
  ready: boolean
  session: Session | null
  user: User | null
  familyId: string | null
  isSuperAdmin: boolean
  syncStatus: SyncStatus
  signIn: (email: string, password: string) => Promise<void>
  signUp: (email: string, password: string, fullName: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

async function loadWorkspace(user: User) {
  if (!supabase) return null
  const { data: familyId, error: workspaceError } = await supabase.rpc('ensure_family_workspace')
  if (workspaceError || !familyId) {
    throw workspaceError ?? new Error('Could not open the family workspace')
  }

  const { data, error } = await supabase
    .from('family_snapshots')
    .select('payload')
    .eq('family_id', familyId)
    .maybeSingle()

  if (error) throw error

  if (isHouseholdSnapshot(data?.payload)) {
    applyHouseholdSnapshot(data.payload)
  } else {
    const snapshot = captureHouseholdSnapshot()
    const { error: saveError } = await supabase.from('family_snapshots').upsert({
      family_id: familyId,
      payload: snapshot,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    })
    if (saveError) throw saveError
  }

  return familyId as string
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(!isSupabaseConfigured)
  const [session, setSession] = useState<Session | null>(null)
  const [familyId, setFamilyId] = useState<string | null>(null)
  const [isSuperAdmin, setIsSuperAdmin] = useState(false)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle')
  const familyIdRef = useRef<string | null>(null)
  const hydratingRef = useRef(false)
  const saveTimer = useRef<number | null>(null)

  const persistSnapshot = useCallback(async () => {
    if (!supabase || !familyIdRef.current || hydratingRef.current) return
    setSyncStatus('saving')
    const userId = (await supabase.auth.getUser()).data.user?.id
    const { error } = await supabase.from('family_snapshots').upsert({
      family_id: familyIdRef.current,
      payload: captureHouseholdSnapshot(),
      updated_by: userId ?? null,
      updated_at: new Date().toISOString(),
    })
    if (error) {
      setSyncStatus('error')
      toast.error(i18n.t('auth.syncError'))
      return
    }
    setSyncStatus('saved')
  }, [])

  const hydrate = useCallback(async (nextSession: Session | null) => {
    if (!supabase) {
      setReady(true)
      return
    }
    if (!nextSession?.user) {
      familyIdRef.current = null
      setFamilyId(null)
      setIsSuperAdmin(false)
      setSyncStatus('idle')
      setReady(true)
      return
    }

    hydratingRef.current = true
    setSyncStatus('loading')
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('is_super_admin')
        .eq('id', nextSession.user.id)
        .maybeSingle()
      const superAdmin = Boolean(profile?.is_super_admin)
      setIsSuperAdmin(superAdmin)

      if (superAdmin) {
        familyIdRef.current = null
        setFamilyId(null)
        setSyncStatus('idle')
        return
      }

      const id = await loadWorkspace(nextSession.user)
      familyIdRef.current = id
      setFamilyId(id)
      setSyncStatus('saved')
    } catch (error) {
      console.error(error)
      setIsSuperAdmin(false)
      setSyncStatus('error')
      toast.error(i18n.t('auth.syncError'))
    } finally {
      hydratingRef.current = false
      setReady(true)
    }
  }, [])

  useEffect(() => {
    if (!supabase) return

    let active = true
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      void hydrate(data.session)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setReady(false)
      void hydrate(nextSession)
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [hydrate])

  useEffect(() => {
    if (!isSupabaseConfigured) return
    const unsub = useNestoraStore.subscribe(() => {
      if (!familyIdRef.current || hydratingRef.current) return
      if (saveTimer.current) window.clearTimeout(saveTimer.current)
      saveTimer.current = window.setTimeout(() => {
        void persistSnapshot()
      }, 700)
    })
    return () => {
      unsub()
      if (saveTimer.current) window.clearTimeout(saveTimer.current)
    }
  }, [persistSnapshot])

  const value = useMemo<AuthContextValue>(
    () => ({
      configured: isSupabaseConfigured,
      ready,
      session,
      user: session?.user ?? null,
      familyId,
      isSuperAdmin,
      syncStatus,
      signIn: async (email, password) => {
        if (!supabase) throw new Error('Supabase is not configured')
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      },
      signUp: async (email, password, fullName) => {
        if (!supabase) throw new Error('Supabase is not configured')
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } },
        })
        if (error) throw error
      },
      signOut: async () => {
        if (!supabase) return
        if (familyIdRef.current) await persistSnapshot()
        const { error } = await supabase.auth.signOut()
        if (error) throw error
      },
    }),
    [familyId, isSuperAdmin, persistSnapshot, ready, session, syncStatus]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
