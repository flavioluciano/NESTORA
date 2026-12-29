import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthProvider'

export function RequireSuperAdmin({ children }: { children: React.ReactNode }) {
  const { ready, isSuperAdmin } = useAuth()

  if (!ready) return null
  if (!isSuperAdmin) return <Navigate to="/" replace />
  return <>{children}</>
}
