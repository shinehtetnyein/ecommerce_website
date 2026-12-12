import React, { useEffect, useState } from 'react';
import { CheckCircle2, MailCheck, ShieldAlert } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/common/AppButton';
import { FormField, TextInput } from '../../../components/common/AppInput';
import { useStore } from '../../../hooks/useStore';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { apiRequest } from '../../../services/api/axiosInstance';

export function VerifyEmailPage() {
  useDocumentTitle('Email Verification');
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';
  const { refreshAuth, addToast } = useStore();

  const [tokenInput, setTokenInput] = useState(initialToken);
  const [status, setStatus] = useState<'idle' | 'verifying' | 'success' | 'error'>(
    initialToken ? 'verifying' : 'idle'
  );
  const [message, setMessage] = useState('');

  const verify = async (rawToken: string) => {
    setStatus('verifying');
    setMessage('');
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ token: rawToken.trim() }),
      });
      await refreshAuth();
      setStatus('success');
      setMessage(res.message);
      addToast('Email address verified', 'success');
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : 'Verification link is invalid or expired.');
    }
  };

  useEffect(() => {
    if (initialToken) {
      void verify(initialToken);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialToken]);

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <MailCheck className="h-5 w-5 text-[var(--accent-text)]" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-[var(--text-main)]">
            Email Verification
          </h1>
        </div>

        {status === 'verifying' ? (
          <p role="status" className="mt-6 text-sm text-[var(--text-muted)]">
            Verifying your email token...
          </p>
        ) : status === 'success' ? (
          <div role="status" className="mt-6 space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
              <p className="text-sm text-[var(--text-main)]">{message}</p>
            </div>
            <Link
              to="/account"
              className="inline-flex w-full items-center justify-center rounded-xl bg-[var(--brand-solid)] px-5 py-2.5 text-sm font-semibold text-[var(--brand-solid-text)] hover:bg-[var(--brand-solid-hover)]"
            >
              Continue to Account
            </Link>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              if (tokenInput.trim()) void verify(tokenInput);
            }}
            className="mt-6 space-y-4"
          >
            {status === 'error' && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{message}</span>
              </div>
            )}

            <FormField
              label="Verification Token"
              hint="Paste the verification token generated after sign-up."
              required
            >
              {(props) => (
                <TextInput
                  {...props}
                  type="text"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                />
              )}
            </FormField>

            <Button type="submit" fullWidth disabled={!tokenInput.trim()}>
              Verify Email Address
            </Button>
          </form>
        )}

        <div className="mt-6 border-t border-[var(--border-subtle)] pt-4 text-center">
          <Link to="/account" className="text-xs font-medium text-[var(--accent-text)] hover:underline">
            Go to Account
          </Link>
        </div>
      </div>
    </div>
  );
}
