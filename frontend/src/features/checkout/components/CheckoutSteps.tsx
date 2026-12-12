import { Check } from 'lucide-react';

export function CheckoutSteps({
  currentStep,
  steps,
}: {
  currentStep: number;
  steps: string[];
}) {
  return (
    <nav aria-label="Checkout progress" className="mb-8">
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {steps.map((label, index) => {
          const stepNum = index + 1;
          const isComplete = stepNum < currentStep;
          const isCurrent = stepNum === currentStep;
          return (
            <li
              key={label}
              aria-current={isCurrent ? 'step' : undefined}
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                isCurrent
                  ? 'border-[var(--brand-solid)] bg-[var(--brand-solid)] text-[var(--brand-solid-text)]'
                  : isComplete
                    ? 'border-[#6366F1]/40 bg-[var(--bg-subtle)] text-[var(--text-main)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-mono tabular-nums ${
                  isCurrent
                    ? 'bg-[var(--bg-surface)] text-[var(--text-main)]'
                    : isComplete
                      ? 'bg-[#4F46E5] text-white'
                      : 'bg-[var(--bg-muted)] text-[var(--text-muted)]'
                }`}
              >
                {isComplete ? <Check className="h-3 w-3" aria-hidden="true" /> : stepNum}
              </span>
              <span className="truncate">{label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
