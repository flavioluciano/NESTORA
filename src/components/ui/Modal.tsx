import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/primitives'
import { useConfirm } from '@/components/ui/ConfirmDialog'
import { pushModalEscape } from '@/components/ui/modalStack'

const ModalCloseContext = createContext<(() => void) | null>(null)

function serializeFields(root: HTMLElement | null) {
  if (!root) return ''
  return Array.from(root.querySelectorAll('input, select, textarea'))
    .map((node) => {
      const field = node as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      if (field instanceof HTMLInputElement && (field.type === 'checkbox' || field.type === 'radio')) {
        return `${field.name}:${field.checked ? '1' : '0'}:${field.value}`
      }
      return `${field.name}:${field.value}`
    })
    .join('|')
}

export function useModalRequestClose() {
  const requestClose = useContext(ModalCloseContext)
  return requestClose ?? (() => undefined)
}

export function ModalActions({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      data-modal-actions
      className={cn(
        'sticky bottom-0 z-10 -mx-6 mt-auto flex items-center justify-end gap-2 border-t border-[var(--border)] bg-[var(--card)] px-6 py-3',
        className
      )}
    >
      {children}
    </div>
  )
}

export function ModalCancelButton({
  children,
  className,
}: {
  children?: React.ReactNode
  className?: string
}) {
  const { t } = useTranslation()
  const requestClose = useModalRequestClose()
  return (
    <Button type="button" variant="outline" className={className} onClick={requestClose}>
      {children ?? t('app.cancel')}
    </Button>
  )
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
  overlayClassName = 'z-50',
  guardUnsaved = true,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: React.ReactNode
  maxWidth?: string
  overlayClassName?: string
  guardUnsaved?: boolean
}) {
  const { t } = useTranslation()
  const confirm = useConfirm()
  const bodyRef = useRef<HTMLDivElement>(null)
  const baselineRef = useRef('')
  const dirtyUiRef = useRef(false)
  const askingRef = useRef(false)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const isDirty = useCallback(() => {
    if (!guardUnsaved) return false
    if (dirtyUiRef.current) return true
    return serializeFields(bodyRef.current) !== baselineRef.current
  }, [guardUnsaved])

  const requestClose = useCallback(async () => {
    if (askingRef.current) return
    if (isDirty()) {
      askingRef.current = true
      const ok = await confirm({
        title: t('app.confirmTitle'),
        message: t('app.confirmLeaveUnsaved'),
        confirmLabel: t('app.leaveWithoutSaving'),
        cancelLabel: t('app.keepEditing'),
        tone: 'danger',
      })
      askingRef.current = false
      if (!ok) return
    }
    onCloseRef.current()
  }, [confirm, isDirty, t])

  useLayoutEffect(() => {
    if (!open) return
    dirtyUiRef.current = false
    baselineRef.current = serializeFields(bodyRef.current)
  }, [open])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const releaseEscape = pushModalEscape(() => {
      void requestClose()
    })
    return () => {
      document.body.style.overflow = previousOverflow
      releaseEscape()
    }
  }, [open, requestClose])

  if (!open) return null

  return (
    <ModalCloseContext.Provider value={() => void requestClose()}>
      <div className={cn('fixed inset-0 flex items-center justify-center p-4 pb-24 lg:pb-4', overlayClassName)}>
        <div className="fixed inset-0 bg-[#0E1311]/55 backdrop-blur-[2px]" onClick={() => void requestClose()} />
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="nestora-modal-title"
          className={cn(
            'relative z-10 flex w-full max-h-[min(90vh,calc(100vh-7rem))] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-2xl lg:max-h-[90vh]',
            maxWidth
          )}
        >
          <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--border)] px-6 py-4">
            <div>
              <h2 id="nestora-modal-title" className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--fg)]">{title}</h2>
              {subtitle && <p className="mt-1 text-[12.5px] text-[var(--muted-fg)]">{subtitle}</p>}
            </div>
            <button
              type="button"
              data-modal-close
              onClick={() => void requestClose()}
              className="rounded-lg p-1.5 text-[var(--muted-fg)] hover:bg-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              aria-label={t('app.close')}
            >
              ✕
            </button>
          </div>
          <div
            ref={bodyRef}
            className="nestora-modal-body min-h-0 flex-1 overflow-y-auto px-6 pt-4"
            onInput={() => {
              dirtyUiRef.current = true
            }}
            onChange={() => {
              dirtyUiRef.current = true
            }}
            onClickCapture={(event) => {
              const button = (event.target as HTMLElement).closest('button')
              if (!button || button.closest('[data-modal-actions]')) return
              dirtyUiRef.current = true
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </ModalCloseContext.Provider>
  )
}
