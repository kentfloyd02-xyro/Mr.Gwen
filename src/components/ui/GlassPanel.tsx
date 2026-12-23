import type { HTMLAttributes, PointerEvent, ReactNode } from 'react'

interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  spotlight?: boolean
}

/**
 * Reusable glass surface with CSS custom-property hover spotlight
 * (zero React re-renders during pointer movement).
 */
export function GlassPanel({
  children,
  className = '',
  spotlight = true,
  onPointerMove,
  ...rest
}: GlassPanelProps) {
  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (spotlight) {
      const rect = e.currentTarget.getBoundingClientRect()
      e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`)
      e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`)
    }
    onPointerMove?.(e)
  }

  return (
    <div
      className={`glass-panel ${spotlight ? 'glass-spotlight' : ''} ${className}`}
      onPointerMove={handlePointerMove}
      {...rest}
    >
      {children}
    </div>
  )
}
