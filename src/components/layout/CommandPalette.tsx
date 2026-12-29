import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Command } from 'cmdk'
import {
  ArrowLeftRight,
  Eye,
  EyeOff,
  FileText,
  Landmark,
  Moon,
  Plus,
  Search,
  Sun,
  Users,
} from 'lucide-react'
import { FLAT_NAV_ITEMS } from './navConfig'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useAuth } from '@/auth/AuthProvider'
import { pushModalEscape } from '@/components/ui/modalStack'

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onQuickAdd: () => void
}

export function CommandPalette({ open, onOpenChange, onQuickAdd }: CommandPaletteProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const { settings, togglePrivacyMode, updateSettings, documents, assets, members, transactions } =
    useNestoraStore()
  const { isSuperAdmin } = useAuth()

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    document.addEventListener('keydown', down)
    return () => document.removeEventListener('keydown', down)
  }, [open, onOpenChange])

  useEffect(() => {
    if (!open) return
    return pushModalEscape(() => onOpenChange(false))
  }, [open, onOpenChange])

  if (!open) return null

  const go = (path: string) => {
    navigate(path)
    onOpenChange(false)
    setSearch('')
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] p-4">
      <div
        className="fixed inset-0 bg-[#0E1311]/55 backdrop-blur-[2px]"
        onClick={() => onOpenChange(false)}
      />
      <Command
        className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--popover)] shadow-2xl"
        label="Command palette"
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--muted-fg)]" />
          <Command.Input
            autoFocus
            value={search}
            onValueChange={setSearch}
            placeholder={t('app.searchPlaceholder')}
            className="w-full bg-transparent text-[13.5px] text-[var(--fg)] placeholder:text-[var(--muted-fg)] focus:outline-none"
          />
          <kbd className="rounded-md border border-[var(--border)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted-fg)]">
            ESC
          </kbd>
        </div>

        <Command.List className="max-h-[400px] overflow-y-auto p-2">
          <Command.Empty className="py-10 text-center text-[13px] text-[var(--muted-fg)]">
            {t('app.noResults')}
          </Command.Empty>

          <Command.Group heading={t('dashboard.quickActions')} className="px-1 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-fg)]">
            <Command.Item
              onSelect={() => {
                onOpenChange(false)
                onQuickAdd()
              }}
              className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-[var(--fg)] aria-selected:bg-[var(--muted)]"
            >
              <Plus className="h-4 w-4 text-[#21483C] dark:text-[#91AD9C]" />
              {t('app.quickAdd')}
            </Command.Item>
            <Command.Item
              onSelect={() => {
                togglePrivacyMode()
                onOpenChange(false)
              }}
              className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-[var(--fg)] aria-selected:bg-[var(--muted)]"
            >
              {settings.privacyMode ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              {settings.privacyMode ? t('app.privacyShow') : t('app.privacyToggle')}
            </Command.Item>
            <Command.Item
              onSelect={() => {
                updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
                onOpenChange(false)
              }}
              className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-[var(--fg)] aria-selected:bg-[var(--muted)]"
            >
              {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {settings.theme === 'dark' ? t('settings.themeLight') : t('settings.themeDark')}
            </Command.Item>
            <Command.Item
              onSelect={() => {
                updateSettings({ language: settings.language === 'pt-BR' ? 'en-IE' : 'pt-BR' })
                onOpenChange(false)
              }}
              className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-[var(--fg)] aria-selected:bg-[var(--muted)]"
            >
              <span className="inline-flex h-4 w-4 items-center justify-center text-[12px]">
                {settings.language === 'pt-BR' ? '🇮🇪' : '🇧🇷'}
              </span>
              {settings.language === 'pt-BR' ? 'Switch to Irish English (en-IE)' : 'Mudar para Português (pt-BR)'}
            </Command.Item>
          </Command.Group>

          <Command.Group heading={t('navGroups.overview')} className="px-1 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-fg)]">
            {FLAT_NAV_ITEMS.filter((item) => item.id !== 'admin' || isSuperAdmin).map((item) => {
              const Icon = item.icon
              return (
                <Command.Item
                  key={item.id}
                  value={`${t(item.labelKey)} ${t(item.groupLabelKey)}`}
                  onSelect={() => go(item.path)}
                  className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium text-[var(--fg)] aria-selected:bg-[var(--muted)]"
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-[var(--muted-fg)]" />
                    {t(item.labelKey)}
                  </span>
                  <span className="text-[11px] font-normal text-[var(--muted-fg)]">
                    {t(item.groupLabelKey)}
                  </span>
                </Command.Item>
              )
            })}
          </Command.Group>

          {search.length > 0 && (
            <>
              <Command.Group heading={t('navGroups.documents')} className="px-1 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-fg)]">
                {documents.slice(0, 6).map((d) => (
                  <Command.Item
                    key={d.id}
                    value={d.title}
                    onSelect={() => go('/documents/vault')}
                    className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-[var(--fg)] aria-selected:bg-[var(--muted)]"
                  >
                    <FileText className="h-4 w-4 text-[#C5A476]" />
                    {d.title}
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading={t('nav.transactions')} className="px-1 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-fg)]">
                {transactions.slice(0, 6).map((tx) => (
                  <Command.Item
                    key={tx.id}
                    value={tx.description}
                    onSelect={() => go('/finances/transactions')}
                    className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-[var(--fg)] aria-selected:bg-[var(--muted)]"
                  >
                    <ArrowLeftRight className="h-4 w-4 text-[var(--muted-fg)]" />
                    {tx.description}
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading={t('navGroups.assets')} className="px-1 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-fg)]">
                {assets.map((a) => (
                  <Command.Item
                    key={a.id}
                    value={a.name}
                    onSelect={() => go('/assets')}
                    className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-[var(--fg)] aria-selected:bg-[var(--muted)]"
                  >
                    <Landmark className="h-4 w-4 text-[#21483C] dark:text-[#91AD9C]" />
                    {a.name}
                  </Command.Item>
                ))}
              </Command.Group>

              <Command.Group heading={t('nav.members')} className="px-1 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted-fg)]">
                {members.map((m) => (
                  <Command.Item
                    key={m.id}
                    value={m.name}
                    onSelect={() => go('/family/members')}
                    className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-[var(--fg)] aria-selected:bg-[var(--muted)]"
                  >
                    <Users className="h-4 w-4 text-[var(--muted-fg)]" />
                    {m.name}
                  </Command.Item>
                ))}
              </Command.Group>
            </>
          )}
        </Command.List>
      </Command>
    </div>
  )
}
