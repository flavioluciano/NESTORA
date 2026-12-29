import React from 'react'
import { cn } from '@/lib/utils'
import { useNestoraStore } from '@/store/useNestoraStore'
import { formatMoney, convertCurrency } from '@/lib/currency'
import type { Currency } from '@/types'

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-[var(--border)] bg-[var(--card)] text-[var(--card-fg)] shadow-[var(--shadow-soft)]',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex items-start justify-between gap-4 p-5 pb-3', className)} {...props} />
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('text-[15px] font-semibold tracking-[-0.015em] text-[var(--fg)]', className)} {...props} />
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-[12.5px] text-[var(--muted-fg)] leading-relaxed', className)} {...props} />
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5 pt-2', className)} {...props} />
}

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'champagne'
type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'icon'

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', ...props }, ref) => {
    const variants: Record<ButtonVariant, string> = {
      primary: 'bg-[#21483C] text-[#F7F5EF] hover:bg-[#193A30] dark:bg-[#91AD9C] dark:text-[#111614] dark:hover:bg-[#A6C0B0] shadow-xs',
      secondary: 'bg-[var(--secondary)] text-[var(--secondary-fg)] hover:opacity-90',
      outline: 'border border-[var(--input)] bg-transparent text-[var(--fg)] hover:bg-[var(--muted)]',
      ghost: 'bg-transparent text-[var(--fg)] hover:bg-[var(--muted)]',
      danger: 'bg-[#B4433B] text-white hover:bg-[#9A3831]',
      champagne: 'bg-[#C5A476] text-[#1D231F] hover:bg-[#B89566] shadow-xs',
    }
    const sizes: Record<ButtonSize, string> = {
      xs: 'h-7 px-2.5 text-[11.5px] rounded-lg gap-1.5',
      sm: 'h-8 px-3 text-[12.5px] rounded-lg gap-1.5',
      md: 'h-9 px-4 text-[13px] rounded-xl gap-2',
      lg: 'h-11 px-5 text-[14px] rounded-xl gap-2',
      icon: 'h-9 w-9 rounded-xl p-0 flex items-center justify-center',
    }
    return (
      <button
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--bg)] whitespace-nowrap',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    )
  }
)
Button.displayName = 'Button'

export function Badge({
  className,
  variant = 'default',
  children,
}: {
  className?: string
  variant?: 'default' | 'forest' | 'sage' | 'champagne' | 'danger' | 'outline' | 'success' | 'warning'
  children: React.ReactNode
}) {
  const styles = {
    default: 'bg-[var(--muted)] text-[var(--muted-fg)]',
    forest: 'bg-[#21483C]/10 text-[#21483C] dark:bg-[#91AD9C]/15 dark:text-[#B8CEBF]',
    sage: 'bg-[#91AD9C]/20 text-[#21483C] dark:text-[#CBE0D2]',
    champagne: 'bg-[#C5A476]/20 text-[#7B5F35] dark:text-[#E2C9A0]',
    danger: 'bg-[#B4433B]/12 text-[#B4433B] dark:text-[#F09A93]',
    success: 'bg-[#2C6E58]/12 text-[#2C6E58] dark:text-[#7CD0B0]',
    warning: 'bg-[#B57F35]/14 text-[#8D6020] dark:text-[#E3BA78]',
    outline: 'border border-[var(--border)] text-[var(--muted-fg)]',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-[0.01em] whitespace-nowrap',
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  )
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-9 w-full rounded-xl border border-[var(--input)] bg-[var(--card)] px-3 text-[13px] text-[var(--fg)] placeholder:text-[var(--muted-fg)]/70 transition focus:outline-none focus:ring-2 focus:ring-[var(--ring)]/30 focus:border-[var(--ring)]',
        className
      )}
      {...props}
    />
  )
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'h-9 w-full rounded-xl border border-[var(--input)] bg-[var(--card)] px-3 text-[13px] text-[var(--fg)] transition focus:outline-none focus:ring-2 focus:ring-[var(--ring)]/30 focus:border-[var(--ring)] cursor-pointer',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'min-h-[84px] w-full rounded-xl border border-[var(--input)] bg-[var(--card)] p-3 text-[13px] text-[var(--fg)] placeholder:text-[var(--muted-fg)]/70 transition focus:outline-none focus:ring-2 focus:ring-[var(--ring)]/30 focus:border-[var(--ring)]',
        className
      )}
      {...props}
    />
  )
}

export function ProgressBar({
  value,
  max = 100,
  color = '#21483C',
  className,
}: {
  value: number
  max?: number
  color?: string
  className?: string
}) {
  const pct = Math.min(100, Math.max(0, max > 0 ? (value / max) * 100 : 0))
  return (
    <div className={cn('h-2 w-full overflow-hidden rounded-full bg-[var(--muted)]', className)}>
      <div
        className="h-full rounded-full transition-all duration-500 ease-out"
        style={{ width: `${pct}%`, backgroundColor: color }}
      />
    </div>
  )
}

/**
 * Money component: respects active locale, privacyMode, and optionally converts
 * to primaryCurrency while preserving native value tooltip.
 */
export function Money({
  amount,
  currency,
  convert = false,
  compact = false,
  signed = false,
  decimals,
  className,
  showOriginalTag = false,
}: {
  amount: number
  currency: Currency
  convert?: boolean
  compact?: boolean
  signed?: boolean
  decimals?: number
  className?: string
  showOriginalTag?: boolean
}) {
  const { language, primaryCurrency, privacyMode } = useNestoraStore((s) => s.settings)
  const targetCurrency = convert ? primaryCurrency : currency
  const displayValue = convert ? convertCurrency(amount, currency, primaryCurrency) : amount
  const formatted = formatMoney(displayValue, targetCurrency, language, { compact, signed, decimals })
  const isConverted = convert && currency !== primaryCurrency

  return (
    <span
      className={cn('tabular-nums', privacyMode && 'privacy-blur', className)}
      title={isConverted ? `${formatMoney(amount, currency, language)} (${currency})` : undefined}
    >
      {formatted}
      {showOriginalTag && isConverted && !privacyMode && (
        <span className="ml-1.5 text-[10.5px] font-normal text-[var(--muted-fg)]">
          ({formatMoney(amount, currency, language, { decimals: 0 })})
        </span>
      )}
    </span>
  )
}

export function MemberAvatar({
  initials,
  color,
  size = 'md',
  className,
  title,
}: {
  initials: string
  color: string
  size?: 'xs' | 'sm' | 'md' | 'lg'
  className?: string
  title?: string
}) {
  const sizes = {
    xs: 'h-6 w-6 text-[10px]',
    sm: 'h-7 w-7 text-[10.5px]',
    md: 'h-9 w-9 text-[12px]',
    lg: 'h-12 w-12 text-[15px]',
  }
  return (
    <div
      title={title}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-[#F7F5EF] ring-2 ring-[var(--card)] select-none',
        sizes[size],
        className
      )}
      style={{ backgroundColor: color }}
    >
      {initials}
    </div>
  )
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  editorial = false,
}: {
  eyebrow?: string
  title: string
  description?: string
  actions?: React.ReactNode
  editorial?: boolean
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C5A476]">
            {eyebrow}
          </p>
        )}
        <h1
          className={cn(
            'text-[26px] leading-[1.15] tracking-[-0.025em] text-[var(--fg)] sm:text-[30px]',
            editorial ? 'font-editorial font-semibold text-[32px] sm:text-[36px]' : 'font-semibold'
          )}
        >
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-[var(--muted-fg)]">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  )
}

export { Modal, ModalActions, ModalCancelButton, useModalRequestClose } from '@/components/ui/Modal'

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border)] px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--muted)] text-[var(--muted-fg)]">
        <Icon className="h-5 w-5" />
      </div>
      <h4 className="text-[14.5px] font-semibold text-[var(--fg)]">{title}</h4>
      <p className="mt-1 max-w-sm text-[12.5px] text-[var(--muted-fg)]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function DemoBanner({ text }: { text: string }) {
  return (
    <div className="mb-4 flex items-center gap-2 rounded-xl border border-[#C5A476]/35 bg-[#C5A476]/10 px-3.5 py-2 text-[12px] text-[#7A5E34] dark:text-[#E5CCA2]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#C5A476] shrink-0" />
      <span>{text}</span>
    </div>
  )
}

export function SkeletonBlock({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-[var(--muted)]', className)} />
}
