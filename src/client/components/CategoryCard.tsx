import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface CategoryCardProps {
  name: string;
  description: string;
  imageUrl: string;
  to: string;
}

export function CategoryCard({ name, description, imageUrl, to }: CategoryCardProps) {
  return (
    <Link
      to={to}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_34px_rgba(17,24,39,0.08)]"
    >
      <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-[var(--bg-subtle)] p-6">
        <img
          src={imageUrl}
          alt={name}
          loading="lazy"
          className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="font-display text-base font-semibold text-[var(--text-main)]">
            {name}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{description}</p>
        </div>
        <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-main)] transition-colors group-hover:text-[var(--accent-text)]">
          Explore
          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
