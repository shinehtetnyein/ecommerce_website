export const componentTokens = {
  button: {
    base: 'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-55',
    variants: {
      primary:
        'bg-[var(--brand-solid)] text-[var(--brand-solid-text)] hover:bg-[var(--brand-solid-hover)]',
      secondary:
        'bg-[var(--bg-muted)] text-[var(--text-main)] hover:bg-[var(--border-subtle)]',
      outline:
        'border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:bg-[var(--bg-subtle)]',
      ghost:
        'bg-transparent text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-main)]',
      danger: 'bg-[#DC2626] text-white hover:bg-[#B91C1C]',
    },
    sizes: {
      sm: 'px-3 py-1.5 text-xs',
      md: 'px-4 py-2.5 text-sm',
      lg: 'px-6 py-3 text-sm',
    },
  },
  input: {
    base: 'field-control w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/75 transition-colors disabled:cursor-not-allowed disabled:opacity-60',
  },
  surface: {
    card: 'rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]',
    subtle: 'rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]',
  },
} as const;
