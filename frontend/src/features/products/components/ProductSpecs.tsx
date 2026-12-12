import { Cpu, HardDrive, Monitor } from 'lucide-react';
import type { ProductSpecs as ProductSpecsType } from '../../../types';

export function ProductSpecs({ specs }: { specs: ProductSpecsType }) {
  return (
    <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
      <h2 className="font-display text-sm font-semibold text-[var(--text-main)]">
        Technical Specifications
      </h2>
      <dl className="mt-3 space-y-2.5 text-xs">
        <div className="flex items-start justify-between gap-4">
          <dt className="flex items-center gap-1.5 text-[var(--text-muted)]">
            <Cpu className="h-3.5 w-3.5" aria-hidden="true" /> Processor
          </dt>
          <dd className="text-right font-medium text-[var(--text-main)]">{specs.processor}</dd>
        </div>
        <div className="flex items-start justify-between gap-4">
          <dt className="flex items-center gap-1.5 text-[var(--text-muted)]">
            <HardDrive className="h-3.5 w-3.5" aria-hidden="true" /> Memory &amp; Storage
          </dt>
          <dd className="text-right font-medium text-[var(--text-main)]">
            {specs.memory} · {specs.storage}
          </dd>
        </div>
        <div className="flex items-start justify-between gap-4">
          <dt className="flex items-center gap-1.5 text-[var(--text-muted)]">
            <Monitor className="h-3.5 w-3.5" aria-hidden="true" /> Display
          </dt>
          <dd className="text-right font-medium text-[var(--text-main)]">{specs.display}</dd>
        </div>
        <div className="flex items-start justify-between gap-4">
          <dt className="text-[var(--text-muted)]">Graphics</dt>
          <dd className="text-right font-medium text-[var(--text-main)]">{specs.graphics}</dd>
        </div>
        <div className="flex items-start justify-between gap-4">
          <dt className="text-[var(--text-muted)]">Weight</dt>
          <dd className="text-right font-mono font-medium text-[var(--text-main)]">{specs.weight}</dd>
        </div>
      </dl>
    </div>
  );
}
