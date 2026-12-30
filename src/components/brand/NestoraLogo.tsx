import React from 'react'
import { cn } from '@/lib/utils'

interface NestoraLogoProps {
  collapsed?: boolean
  tone?: 'default' | 'light'
  size?: 'sm' | 'md' | 'lg'
  showTagline?: boolean
}

export function NestoraSymbol({ className, tone = 'default' }: { className?: string; tone?: 'default' | 'light' }) {
  const house = '#F7F5EF'
  const coin = '#C5A476'
  const coinCore = tone === 'light' ? '#1A332B' : '#21483C'

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <rect
        x="1.5"
        y="1.5"
        width="37"
        height="37"
        rx="11"
        fill={tone === 'light' ? 'rgba(247,245,239,0.14)' : 'currentColor'}
        className={tone === 'light' ? '' : 'text-forest dark:text-[#233E34]'}
      />
      <path
        d="M9.2 19.4L20 10.15L30.8 19.4"
        stroke={house}
        strokeWidth="2.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.55 18.15V28.05C12.55 28.97 13.28 29.7 14.2 29.7H25.8C26.72 29.7 27.45 28.97 27.45 28.05V18.15"
        stroke={house}
        strokeWidth="2.05"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="23.55" r="3.35" fill={coin} />
      <circle cx="20" cy="23.55" r="1.72" stroke={coinCore} strokeWidth="0.85" />
    </svg>
  )
}

export function NestoraLogo({ collapsed = false, tone = 'default', size = 'md', showTagline = false }: NestoraLogoProps) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-9 w-9'
  const textSize = size === 'sm' ? 'text-[20px]' : size === 'lg' ? 'text-[30px]' : 'text-[23px]'

  return (
    <div className="flex items-center gap-2.5 select-none">
      <NestoraSymbol className={iconSize} tone={tone} />
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              'font-editorial font-semibold tracking-[-0.03em]',
              textSize,
              tone === 'light' ? 'text-[#F7F5EF]' : 'text-[var(--fg)]'
            )}
          >
            nestora
            <span className="text-[#C5A476]">.</span>
          </span>
          {showTagline && (
            <span className="mt-1 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[var(--muted-fg)]">
              Family Hub
            </span>
          )}
        </div>
      )}
    </div>
  )
}
