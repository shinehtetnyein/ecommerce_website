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
      className={`inline-flex items-center rounded-lg border border-[#111827]/12 bg-white ${
        compact ? 'h-8' : 'h-10'
      }`}
    >
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => onChange(Math.max(1, value - 1))}
        className="flex h-full items-center justify-center px-2.5 text-[#111827] transition-colors hover:bg-[#F3F4F6] disabled:opacity-40"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span
        className={`min-w-[2rem] text-center font-mono text-sm font-medium tabular-nums text-[#111827] ${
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
        className="flex h-full items-center justify-center px-2.5 text-[#111827] transition-colors hover:bg-[#F3F4F6] disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
