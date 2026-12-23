import type { ButtonHTMLAttributes, ReactNode } from 'react'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  active?: boolean
  variant?: 'ghost' | 'primary' | 'danger'
  children: ReactNode
}

export function IconButton({
  label,
  active = false,
  variant = 'ghost',
  className = '',
  children,
  ...rest
}: IconButtonProps) {
  const variantClasses =
    variant === 'primary'
      ? 'bg-[var(--primary)] text-[var(--primary-fg)] border-transparent hover:brightness-105'
      : variant === 'danger'
        ? 'bg-[var(--accent-soft)] text-[var(--danger)] border-[var(--danger)]/25 hover:bg-[var(--danger)]/20'
        : active
          ? 'bg-[var(--primary)]/18 text-[var(--primary)] border-[var(--border-strong)]'
          : 'bg-transparent text-[var(--fg-muted)] border-transparent hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]'

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all duration-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${variantClasses} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}
