import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Page Not Found');

  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center justify-center px-4 py-24 text-center sm:px-6 lg:px-8">
      <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-muted)] text-[var(--text-muted)]">
        <Compass className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[var(--accent-text)]">
        Error 404
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[var(--text-main)]">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-sm text-[var(--text-muted)]">
        The page you requested does not exist or may have been moved. Browse our precision laptop catalog or return to the storefront.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-solid)] px-5 py-2.5 text-sm font-medium text-[var(--brand-solid-text)] hover:bg-[var(--brand-solid-hover)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Link>
        <Link
          to="/shop"
          className="inline-flex items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-main)] hover:bg-[var(--bg-subtle)]"
        >
          Browse Catalog
        </Link>
      </div>
    </div>
  );
}
