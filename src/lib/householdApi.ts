import { supabase } from '@/lib/supabase'
import type { HouseholdSnapshot } from '@/lib/householdSnapshot'

async function invokeHousehold<T>(body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('The family service is unavailable right now.')
  const { data, error } = await supabase.functions.invoke('nestora-household', { body })
  if (error) throw error
  if (data?.error) throw new Error(String(data.error))
  return data as T
}

async function invokeHouseholdAction<T>(action: string, extra: Record<string, unknown> = {}) {
  return invokeHousehold<T>({ action, ...extra })
}

export const householdApi = {
  load: () => invokeHouseholdAction<{ familyId: string; payload: HouseholdSnapshot }>('load'),
  save: (payload: HouseholdSnapshot) => invokeHouseholdAction<{ saved: boolean }>('save', { payload }),
  uploadDocument: async (file: File, documentId: string) => {
    if (!supabase) throw new Error('The family service is unavailable right now.')
    const body = new FormData()
    body.append('action', 'uploadDocument')
    body.append('documentId', documentId)
    body.append('file', file)
    const { data, error } = await supabase.functions.invoke('nestora-household', { body })
    if (error) throw error
    if (data?.error) throw new Error(String(data.error))
    return data as {
      documentId: string
      storagePath: string
      previewUrl: string | null
      fileName: string
      fileSizeKB: number
      fileType: 'pdf' | 'image' | 'doc'
    }
  },
  deleteDocumentFile: (storagePath: string) =>
    invokeHouseholdAction<{ deleted: boolean }>('deleteDocumentFile', { storagePath }),
}
