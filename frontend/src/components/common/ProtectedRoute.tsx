import React from 'react';
import { Lock, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useStore } from '../../hooks/useStore';
import type { UserRole } from '../../types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: readonly UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, authLoading } = useStore();

  if (authLoading) {
    return (
      <div role="status" aria-label="Verifying session" className="mx-auto max-w-4xl px-4 py-16">
        <div className="h-44 animate-pulse rounded-2xl bg-[var(--bg-muted)]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8">
          <Lock className="mx-auto h-10 w-10 text-[var(--accent-text)]" aria-hidden="true" />
          <h1 className="mt-4 font-display text-xl font-bold text-[var(--text-main)]">
            Sign in required
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Please sign in to your Vanguard Atelier account to access this protected page.
          </p>
          <Link
            to="/account"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-[var(--brand-solid)] px-5 py-2.5 text-sm font-semibold text-[var(--brand-solid-text)] hover:bg-[var(--brand-solid-hover)]"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8">
          <ShieldAlert className="mx-auto h-10 w-10 text-[var(--danger-text)]" aria-hidden="true" />
          <h1 className="mt-4 font-display text-xl font-bold text-[var(--text-main)]">
            Access restricted
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Your current account role does not have permission to view this section.
          </p>
          <Link
            to="/account"
            className="mt-6 inline-flex items-center justify-center rounded-xl border border-[var(--border-strong)] px-5 py-2.5 text-sm font-medium text-[var(--text-main)] hover:bg-[var(--bg-subtle)]"
          >
            Back to Account
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
