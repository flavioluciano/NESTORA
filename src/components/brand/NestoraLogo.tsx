import React from 'react'
import { cn } from '@/lib/utils'

interface NestoraLogoProps {
  collapsed?: boolean
  tone?: 'default' | 'light'
  size?: 'sm' | 'md' | 'lg'
  showTagline?: boolean
}

export function NestoraSymbol({ className, tone = 'default' }: { className?: string; tone?: 'default' | 'light' }) {
  const strokeMain = tone === 'light' ? '#F7F5EF' : '#21483C'
  const accent = '#C5A476'
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('shrink-0', className)}
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="32"
        height="32"
        rx="10"
        fill={tone === 'light' ? 'rgba(247,245,239,0.12)' : 'currentColor'}
        className={tone === 'light' ? '' : 'text-forest dark:text-[#233E34]'}
      />
      {/* Minimalist architectural arch / house + inner hearth dot */}
      <path
        d="M9.5 19.2L18 11L26.5 19.2"
        stroke="#F7F5EF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 17.5V24.5C12.5 25.0523 12.9477 25.5 13.5 25.5H22.5C23.0523 25.5 23.5 25.0523 23.5 24.5V17.5"
        stroke={strokeMain === '#F7F5EF' ? '#F7F5EF' : '#F7F5EF'}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="20.5" r="2.2" fill={accent} />
    </svg>
  )
}

export function NestoraLogo({ collapsed = false, tone = 'default', size = 'md', showTagline = false }: NestoraLogoProps) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8'
  const textSize = size === 'sm' ? 'text-[17px]' : size === 'lg' ? 'text-[24px]' : 'text-[19px]'

  return (
    <div className="flex items-center gap-2.5 select-none">
      <NestoraSymbol className={iconSize} tone={tone} />
      {!collapsed && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              'font-semibold tracking-[-0.03em]',
              textSize,
              tone === 'light' ? 'text-[#F7F5EF]' : 'text-[var(--fg)]'
            )}
          >
            nestora
            <span className="text-[#C5A476]">.</span>
          </span>
          {showTagline && (
            <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--muted-fg)]">
              Family Hub
            </span>
          )}
        </div>
      )}
    </div>
  )
}
