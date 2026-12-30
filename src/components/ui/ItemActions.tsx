import { Pencil, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/components/ui/ConfirmDialog'

export function ItemActions({
  name,
  onEdit,
  onDelete,
}: {
  name: string
  onEdit?: () => void
  onDelete: () => void | Promise<void>
}) {
  const { t } = useTranslation()
  const confirm = useConfirm()

  return (
    <div className="flex items-center gap-1">
      {onEdit && (
        <button
          type="button"
          onClick={onEdit}
          aria-label={t('app.edit')}
          title={t('app.edit')}
          className="rounded p-1.5 text-[var(--muted-fg)] hover:bg-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      )}
      <button
        type="button"
        onClick={async () => {
          const ok = await confirm({
            message: t('app.confirmDeleteNamed', { name }),
            confirmLabel: t('app.delete'),
            tone: 'danger',
          })
          if (!ok) return
          await onDelete()
        }}
        aria-label={t('app.delete')}
        title={t('app.delete')}
        className="rounded p-1.5 text-[var(--muted-fg)] hover:bg-[#B4433B]/10 hover:text-[#B4433B] cursor-pointer"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}
