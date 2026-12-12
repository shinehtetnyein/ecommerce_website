import React, { useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../../components/common/AppButton';
import { FormField, TextInput } from '../../../components/common/AppInput';
import { ThemeToggle } from '../../../components/common/ThemeToggle';
import { focusFirstInvalidControl, isValidEmailFormat } from '../../../utils/validation';

interface AdminLoginViewProps {
  onLogin: (email: string, password: string) => Promise<void>;
  error: string | null;
  loading: boolean;
}

export function AdminLoginView({ onLogin, error, loading }: AdminLoginViewProps) {
  const [loginEmail, setLoginEmail] = useState('shine@gmail.com');
  const [loginPassword, setLoginPassword] = useState('123');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const rawErrors = {
    email: !isValidEmailFormat(loginEmail) ? 'Enter a valid operator email address.' : '',
    password: loginPassword.length === 0 ? 'Enter your password.' : '',
  };

  const getError = (key: keyof typeof rawErrors) =>
    submitted || touched[key] ? rawErrors[key] : '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (rawErrors.email || rawErrors.password) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(formRef.current));
      return;
    }
    onLogin(loginEmail.trim(), loginPassword);
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-[var(--bg-subtle)] px-4 py-12 text-[var(--text-main)]">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="font-display text-lg font-bold text-[var(--text-main)]">
              Vanguard Atelier
            </span>
            <p className="text-xs font-medium text-[var(--text-muted)]">Operations Console</p>
          </div>
          <ThemeToggle />
        </div>

        <h1 className="mt-6 font-display text-2xl font-bold tracking-tight text-[var(--text-main)]">
          Admin Sign In
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Manage hardware inventory, fulfillment queues, and customer support.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-sm text-[var(--danger-text)]"
          >
            {error}
          </div>
        )}

        <form ref={formRef} noValidate onSubmit={handleSubmit} className="mt-6 space-y-4">
          <FormField label="Operator Email" required error={getError('email')}>
            {(props) => (
              <TextInput
                {...props}
                type="email"
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                onBlur={() => setTouched((p) => ({ ...p, email: true }))}
              />
            )}
          </FormField>

          <FormField label="Password" required error={getError('password')}>
            {(props) => (
              <TextInput
                {...props}
                type="password"
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                onBlur={() => setTouched((p) => ({ ...p, password: true }))}
              />
            )}
          </FormField>

          <Button type="submit" fullWidth loading={loading} size="lg">
            {loading ? 'Signing In...' : 'Enter Operations Console'}
          </Button>
        </form>

        <div className="mt-6 rounded-xl bg-[var(--bg-subtle)] p-3.5 text-xs text-[var(--text-muted)]">
          Demo admin credentials: <span className="font-mono text-[var(--text-main)]">shine@gmail.com</span> ·{' '}
          <span className="font-mono text-[var(--text-main)]">123</span>
        </div>

        <div className="mt-5 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
