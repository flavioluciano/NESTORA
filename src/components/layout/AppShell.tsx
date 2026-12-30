import React, { useEffect, useMemo, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FolderOpen,
  Home,
  Inbox,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  Wallet,
  X,
} from 'lucide-react'
import { NestoraLogo } from '@/components/brand/NestoraLogo'
import { FLAT_NAV_ITEMS, NAV_GROUPS } from './navConfig'
import { CommandPalette } from './CommandPalette'
import { QuickAddModal } from './QuickAddModal'
import { useNestoraStore } from '@/store/useNestoraStore'
import { useAuth } from '@/auth/AuthProvider'
import { cn } from '@/lib/utils'
import { MemberAvatar } from '@/components/ui/primitives'

export function AppShell() {
  const { t } = useTranslation()
  const location = useLocation()
  const { settings, updateSettings, togglePrivacyMode, inbox, members } = useNestoraStore()
  const { configured, user, syncStatus, signOut, isSuperAdmin } = useAuth()
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [quickAddOpen, setQuickAddOpen] = useState(false)

  const pendingInbox = inbox.filter((i) => i.status === 'pending').length

  useEffect(() => {
    const run = () => useNestoraStore.getState().generateRecurringExpenses()
    const unsub = useNestoraStore.persist.onFinishHydration(run)
    if (useNestoraStore.persist.hasHydrated()) run()
    return unsub
  }, [])

  useEffect(() => {
    document.documentElement.lang = settings.language
  }, [settings.language])

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement
    const apply = (mode: 'light' | 'dark') => {
      if (mode === 'dark') root.classList.add('dark')
      else root.classList.remove('dark')
    }
    if (settings.theme === 'system') {
      const mql = window.matchMedia('(prefers-color-scheme: dark)')
      apply(mql.matches ? 'dark' : 'light')
      const handler = (e: MediaQueryListEvent) => apply(e.matches ? 'dark' : 'light')
      mql.addEventListener('change', handler)
      return () => mql.removeEventListener('change', handler)
    } else {
      apply(settings.theme)
    }
  }, [settings.theme])

  const activeNav = useMemo(() => {
    const exact = FLAT_NAV_ITEMS.find((i) => i.path === location.pathname)
    if (exact) return exact
    return FLAT_NAV_ITEMS.find((i) => i.path !== '/' && location.pathname.startsWith(i.path))
  }, [location.pathname])

  const primaryMember = members[0]

  const renderNavContent = (collapsed: boolean, onLinkClick?: () => void) => (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className={cn('flex h-16 shrink-0 items-center justify-between px-4', collapsed && 'justify-center px-2')}>
        <NavLink to="/" onClick={onLinkClick} className="focus:outline-none">
          <NestoraLogo collapsed={collapsed} showTagline={!collapsed} />
        </NavLink>
      </div>

      {/* Quick search trigger inside sidebar */}
      {!collapsed && (
        <div className="px-3 pb-3">
          <button
            onClick={() => setCommandOpen(true)}
            className="flex w-full items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--card)]/70 px-3 py-2 text-[12.5px] text-[var(--muted-fg)] transition hover:bg-[var(--card)] hover:text-[var(--fg)] cursor-pointer"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t('app.search')}...</span>
            </span>
            <kbd className="rounded bg-[var(--muted)] px-1.5 py-0.5 text-[10px] font-medium">
              ⌘K
            </kbd>
          </button>
        </div>
      )}

      {/* Navigation groups */}
      <nav className="flex-1 overflow-y-auto px-2.5 pb-4 space-y-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.id}>
            {!collapsed && (
              <p className="mb-1.5 flex items-center gap-1.5 px-2.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted-fg)]/90">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: group.accent }} />
                {t(group.labelKey)}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.filter((item) => item.id !== 'admin' || isSuperAdmin).map((item) => {
                const Icon = item.icon
                const isInbox = item.id === 'inbox'
                const isLive = item.badge === 'LIVE'
                return (
                  <NavLink
                    key={item.id}
                    to={item.path}
                    end={item.path === '/' || item.path === '/finances' || item.path === '/assets' || item.path === '/intelligence' || item.path === '/settings'}
                    onClick={onLinkClick}
                    title={collapsed ? t(item.labelKey) : undefined}
                    style={({ isActive }) =>
                      isActive
                        ? { backgroundColor: group.accent, boxShadow: `0 4px 12px -4px ${group.accent}80` }
                        : undefined
                    }
                    className={({ isActive }) =>
                      cn(
                        'group flex items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[12.75px] font-medium transition-all duration-150',
                        collapsed && 'justify-center px-0 py-2',
                        isActive
                          ? 'text-white'
                          : 'text-[var(--muted-fg)] hover:bg-[var(--muted)]/75 hover:text-[var(--fg)]'
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon
                          className="h-[16px] w-[16px] shrink-0 transition-transform group-hover:scale-105"
                          style={{ color: isActive ? '#FFFFFF' : group.accent }}
                        />
                        {!collapsed && (
                          <span className="flex-1 truncate">{t(item.labelKey)}</span>
                        )}
                        {!collapsed && isInbox && pendingInbox > 0 && (
                          <span className="rounded-full bg-[#F59E0B] px-1.5 py-0.5 text-[10px] font-bold text-[#1A160B] tabular-nums">
                            {pendingInbox}
                          </span>
                        )}
                        {!collapsed && item.badge && (
                          <span
                            className={cn(
                              'rounded-full px-1.5 py-0.5 text-[9.5px] font-bold tracking-wide',
                              isActive
                                ? 'bg-white/25 text-white'
                                : isLive
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                            )}
                          >
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Workspace footer */}
      <div className="shrink-0 border-t border-[var(--sidebar-border)] p-3">
        {!collapsed ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2.5 rounded-xl bg-[var(--card)]/70 p-2">
              {primaryMember && (
                <MemberAvatar
                  initials={primaryMember.initials}
                  color={primaryMember.avatarColor}
                  size="sm"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] font-semibold text-[var(--fg)]">
                  {settings.familyName}
                </p>
                <p className="truncate text-[10.5px] text-[var(--muted-fg)]">
                  {settings.country} · {settings.primaryCurrency} · {settings.currentPlan.toUpperCase()}
                </p>
              </div>
            </div>
            {configured && user && (
              <button
                onClick={() => {
                  onLinkClick?.()
                  void signOut()
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-[12.5px] font-medium text-[var(--muted-fg)] transition hover:bg-[var(--muted)] hover:text-[var(--fg)] cursor-pointer lg:hidden"
              >
                <LogOut className="h-4 w-4" />
                {t('settings.signOut')}
              </button>
            )}
          </div>
        ) : (
          <div className="flex justify-center">
            {primaryMember && (
              <MemberAvatar
                initials={primaryMember.initials}
                color={primaryMember.avatarColor}
                size="sm"
              />
            )}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--fg)] flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[80] focus:rounded-xl focus:bg-[var(--card)] focus:px-3 focus:py-2 focus:text-[13px] focus:font-semibold"
      >
        {t('app.skipToContent')}
      </a>
      {/* Desktop collapsible sidebar */}
      <aside
        className={cn(
          'hidden lg:flex fixed inset-y-0 left-0 z-30 flex-col border-r border-[var(--sidebar-border)] bg-[var(--sidebar-bg)] transition-[width] duration-200 ease-out no-print',
          sidebarCollapsed ? 'w-[70px]' : 'w-[254px]'
        )}
      >
        {renderNavContent(sidebarCollapsed)}
        <button
          onClick={() => setSidebarCollapsed((c) => !c)}
          aria-label={t('app.toggleSidebar')}
          className="absolute -right-3 top-20 flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--card)] text-[var(--muted-fg)] shadow-xs transition hover:text-[var(--fg)] cursor-pointer"
        >
          {sidebarCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>
      </aside>

      {/* Mobile slide-over drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-[#0E1311]/55 backdrop-blur-[2px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 30, stiffness: 320 }}
              className="fixed inset-y-0 left-0 w-[272px] bg-[var(--sidebar-bg)] pt-[env(safe-area-inset-top)] shadow-2xl"
            >
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="absolute right-3 top-4 rounded-lg p-1.5 text-[var(--muted-fg)] hover:bg-[var(--muted)]"
                aria-label={t('app.closeMenu')}
              >
                <X className="h-4 w-4" />
              </button>
              {renderNavContent(false, () => setMobileMenuOpen(false))}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main content area */}
      <div
        className={cn(
          'flex min-h-screen flex-1 flex-col transition-[margin-left] duration-200 ease-out min-w-0',
          sidebarCollapsed ? 'lg:ml-[70px]' : 'lg:ml-[254px]'
        )}
      >
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-[calc(4rem+env(safe-area-inset-top))] shrink-0 items-center justify-between gap-2 overflow-hidden border-b border-[var(--border)] bg-[var(--bg)]/85 px-3 pt-[env(safe-area-inset-top)] backdrop-blur-md sm:gap-3 sm:px-6 lg:px-8 no-print">
          <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="shrink-0 rounded-xl p-2 text-[var(--fg)] hover:bg-[var(--muted)] lg:hidden"
              aria-label={t('app.openMenu')}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden min-w-0 items-center gap-2 text-[12.5px] sm:flex">
              <span className="truncate text-[var(--muted-fg)]">
                {activeNav ? t(activeNav.groupLabelKey) : 'Nestora'}
              </span>
              <span className="text-[var(--muted-fg)]/50">/</span>
              <span className="truncate font-semibold text-[var(--fg)]">
                {activeNav ? t(activeNav.labelKey) : t('nav.home')}
              </span>
            </div>
            <div className="shrink-0 sm:hidden">
              <NestoraLogo collapsed size="sm" />
            </div>
          </div>

          {/* Right controls */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {/* Demo badge (desktop) */}
            <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-[#C5A476]/35 bg-[#C5A476]/10 px-2.5 py-1 text-[10.5px] font-semibold text-[#8A6A3B] dark:text-[#E2C9A0]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#C5A476]" />
              {configured
                ? syncStatus === 'saving'
                  ? t('settings.syncSaving')
                  : syncStatus === 'error'
                    ? t('settings.syncError')
                    : t('settings.syncSaved')
                : t('app.demoBadge')}
            </span>

            {/* Independent Language & Currency quick toggles */}
            <div className="flex items-center rounded-xl border border-[var(--border)] bg-[var(--card)] p-0.5 text-[11px] font-semibold">
              <button
                onClick={() =>
                  updateSettings({ language: settings.language === 'pt-BR' ? 'en-IE' : 'pt-BR' })
                }
                className="rounded-lg px-1.5 py-1 text-[var(--fg)] transition hover:bg-[var(--muted)] cursor-pointer sm:px-2"
                title={t('settings.language')}
                aria-label={t('settings.language')}
              >
                {settings.language === 'pt-BR' ? 'PT' : 'EN'}
              </button>
              <span className="h-3 w-px bg-[var(--border)]" />
              <button
                onClick={() =>
                  updateSettings({
                    primaryCurrency: settings.primaryCurrency === 'EUR' ? 'BRL' : 'EUR',
                  })
                }
                className="rounded-lg px-1.5 py-1 text-[#21483C] dark:text-[#91AD9C] transition hover:bg-[var(--muted)] cursor-pointer tabular-nums sm:px-2"
                title={t('settings.primaryCurrency')}
                aria-label={t('settings.primaryCurrency')}
              >
                {settings.primaryCurrency}
              </button>
            </div>

            {/* Search button */}
            <button
              onClick={() => setCommandOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--muted-fg)] transition hover:text-[var(--fg)] cursor-pointer"
              title={`${t('app.search')} (⌘K)`}
              aria-label={`${t('app.search')} (⌘K)`}
            >
              <Search className="h-4 w-4" />
            </button>

            {/* Privacy toggle */}
            <button
              onClick={togglePrivacyMode}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] transition cursor-pointer',
                settings.privacyMode
                  ? 'border-[#C5A476] text-[#9E7E50] bg-[#C5A476]/10'
                  : 'text-[var(--muted-fg)] hover:text-[var(--fg)]'
              )}
              title={settings.privacyMode ? t('app.privacyShow') : t('app.privacyToggle')}
              aria-label={settings.privacyMode ? t('app.privacyShow') : t('app.privacyToggle')}
            >
              {settings.privacyMode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>

            {/* Theme toggle */}
            <button
              onClick={() =>
                updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--muted-fg)] transition hover:text-[var(--fg)] cursor-pointer"
              title={t('settings.theme')}
              aria-label={t('settings.theme')}
            >
              {settings.theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Inbox */}
            <NavLink
              to="/inbox"
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--muted-fg)] transition hover:text-[var(--fg)]"
              title={t('nav.inbox')}
              aria-label={t('nav.inbox')}
            >
              <Inbox className="h-4 w-4" />
              {pendingInbox > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C5A476] px-1 text-[9.5px] font-bold text-[#1D231F] tabular-nums">
                  {pendingInbox}
                </span>
              )}
            </NavLink>

            {/* Universal Quick Add */}
            <button
              onClick={() => setQuickAddOpen(true)}
              className="hidden h-9 items-center gap-1.5 rounded-xl bg-[#21483C] px-3 text-[12.5px] font-semibold text-[#F7F5EF] shadow-xs transition hover:bg-[#193A30] dark:bg-[#91AD9C] dark:text-[#111614] cursor-pointer lg:inline-flex"
            >
              <Plus className="h-4 w-4" />
              <span>{t('app.quickAdd')}</span>
            </button>

            {configured && user && (
              <button
                onClick={() => {
                  void signOut()
                }}
                className="hidden h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--muted-fg)] transition hover:text-[var(--fg)] cursor-pointer lg:flex"
                title={t('settings.signOut')}
                aria-label={t('settings.signOut')}
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </header>

        {/* Page Outlet with smooth transitions */}
        <main id="main-content" className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 pb-[calc(8rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:pb-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex h-[calc(4rem+env(safe-area-inset-bottom))] items-center justify-around border-t border-[var(--border)] bg-[var(--card)]/95 px-1 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden no-print">
        {[
          { to: '/', icon: Home, label: t('nav.home') },
          { to: '/finances', icon: Wallet, label: t('navGroups.finances') },
        ].map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10.5px] font-medium transition',
                  isActive ? 'text-[#21483C] dark:text-[#91AD9C]' : 'text-[var(--muted-fg)]'
                )
              }
            >
              <Icon className="h-5 w-5" />
              <span className="max-w-[68px] truncate">{item.label}</span>
            </NavLink>
          )
        })}
        <button
          onClick={() => setQuickAddOpen(true)}
          aria-label={t('app.quickAdd')}
          className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#21483C] text-[#F7F5EF] shadow-[var(--shadow-card)] dark:bg-[#91AD9C] dark:text-[#111614]"
        >
          <Plus className="h-5 w-5" />
        </button>
        {[
          { to: '/documents/vault', icon: FolderOpen, label: t('navGroups.documents') },
        ].map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10.5px] font-medium transition',
                  isActive ? 'text-[#21483C] dark:text-[#91AD9C]' : 'text-[var(--muted-fg)]'
                )
              }
            >
              <Icon className="h-5 w-5" />
              <span className="max-w-[68px] truncate">{item.label}</span>
            </NavLink>
          )
        })}
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[10.5px] font-medium text-[var(--muted-fg)]"
        >
          <Menu className="h-5 w-5" />
          <span>{t('app.menu')}</span>
        </button>
      </nav>

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        onQuickAdd={() => setQuickAddOpen(true)}
      />
      <QuickAddModal open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
    </div>
  )
}
