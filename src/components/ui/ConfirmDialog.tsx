import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/primitives'
import { pushModalEscape } from '@/components/ui/modalStack'

export interface ConfirmOptions {
  title?: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'default'
}

interface ConfirmContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null)

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation()
  const [pending, setPending] = useState<(ConfirmOptions & { resolve: (value: boolean) => void }) | null>(null)

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setPending({ ...options, resolve })
    })
  }, [])

  const close = (value: boolean) => {
    pending?.resolve(value)
    setPending(null)
  }

  const value = useMemo(() => ({ confirm }), [confirm])

  useEffect(() => {
    if (!pending) return
    return pushModalEscape(() => close(false))
  }, [pending])

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      {pending && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 pb-24 lg:pb-4">
          <div className="fixed inset-0 bg-[#0E1311]/55 backdrop-blur-[2px]" onClick={() => close(false)} />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="nestora-confirm-title"
            className="relative z-10 flex w-full max-w-md max-h-[min(90vh,calc(100vh-7rem))] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-2xl lg:max-h-[90vh]"
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--border)] px-6 py-4">
              <h2 id="nestora-confirm-title" className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--fg)]">
                {pending.title || t('app.confirmTitle')}
              </h2>
              <button
                type="button"
                onClick={() => close(false)}
                className="rounded-lg p-1.5 text-[var(--muted-fg)] hover:bg-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
                aria-label={t('app.close')}
              >
                ✕
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
              <p className="text-[13.5px] leading-relaxed text-[var(--muted-fg)]">{pending.message}</p>
            </div>
            <div className="flex shrink-0 justify-end gap-2 border-t border-[var(--border)] bg-[var(--card)] px-6 py-3">
              <Button type="button" variant="outline" onClick={() => close(false)}>
                {pending.cancelLabel || t('app.cancel')}
              </Button>
              <Button
                type="button"
                variant={pending.tone === 'danger' ? 'danger' : 'primary'}
                onClick={() => close(true)}
              >
                {pending.confirmLabel || t('app.confirm')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm must be used within ConfirmProvider')
  return ctx.confirm
}
