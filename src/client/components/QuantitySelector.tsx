import { Minus, Plus } from 'lucide-react';

export function QuantitySelector({
  value,
  max = 99,
  onChange,
  compact = false,
}: {
  value: number;
  max?: number;
  onChange: (next: number) => void;
  compact?: boolean;
}) {
  return (
    <div
      className={`inline-flex items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] ${
        compact ? 'h-8' : 'h-10'
      }`}
    >
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => onChange(Math.max(1, value - 1))}
        className="flex h-full items-center justify-center px-2.5 text-[var(--text-main)] transition-colors hover:bg-[var(--bg-muted)] disabled:opacity-40"
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <span
        aria-live="polite"
        className={`min-w-[2rem] text-center font-mono text-sm font-medium tabular-nums text-[var(--text-main)] ${
          compact ? 'px-1' : 'px-2'
        }`}
      >
        {value}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="flex h-full items-center justify-center px-2.5 text-[var(--text-main)] transition-colors hover:bg-[var(--bg-muted)] disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
