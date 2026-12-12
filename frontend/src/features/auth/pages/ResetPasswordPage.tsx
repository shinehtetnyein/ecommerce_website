import React, { useRef, useState } from 'react';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/common/AppButton';
import { FormField, TextInput } from '../../../components/common/AppInput';
import { useStore } from '../../../hooks/useStore';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { apiRequest } from '../../../services/api/axiosInstance';
import { focusFirstInvalidControl, isValidEmailFormat } from '../../../utils/validation';

export function ResetPasswordPage() {
  useDocumentTitle('Reset Password');
  const [searchParams, setSearchParams] = useSearchParams();
  const initialToken = searchParams.get('token') || '';
  const { addToast } = useStore();

  const [requestEmail, setRequestEmail] = useState('');
  const [requestBusy, setRequestBusy] = useState(false);
  const [requestTouched, setRequestTouched] = useState(false);
  const [requestSubmitted, setRequestSubmitted] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [requestMsg, setRequestMsg] = useState('');

  const [token, setToken] = useState(initialToken);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetDone, setResetDone] = useState(false);
  const [resetTouched, setResetTouched] = useState<Record<string, boolean>>({});
  const [resetSubmitted, setResetSubmitted] = useState(false);

  const requestFormRef = useRef<HTMLFormElement>(null);
  const resetFormRef = useRef<HTMLFormElement>(null);

  const emailError = !isValidEmailFormat(requestEmail)
    ? 'Enter an email address in the format you@example.com.'
    : '';

  const resetErrors = {
    token: token.trim().length < 16 ? 'Enter a valid reset token from your reset link.' : '',
    password: password.length < 6 ? 'New password must be at least 6 characters.' : '',
    confirm:
      confirmPassword !== password || confirmPassword.length === 0
        ? 'Passwords must match.'
        : '',
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRequestSubmitted(true);
    if (emailError) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(requestFormRef.current));
      return;
    }

    setRequestBusy(true);
    try {
      const res = await apiRequest<{
        message: string;
        previewUrl?: string;
        devToken?: string;
      }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: requestEmail.trim() }),
      });
      setRequestMsg(res.message);
      setPreviewUrl(res.previewUrl || null);
      if (res.devToken) {
        setToken(res.devToken);
        setSearchParams({ token: res.devToken });
      }
      addToast('Password reset link generated', 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Unable to request password reset', 'error');
    } finally {
      setRequestBusy(false);
    }
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetSubmitted(true);
    if (resetErrors.token || resetErrors.password || resetErrors.confirm) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(resetFormRef.current));
      return;
    }

    setResetBusy(true);
    try {
      await apiRequest<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          token: token.trim(),
          password,
          password_confirmation: confirmPassword,
        }),
      });
      setResetDone(true);
      addToast('Password updated. Please sign in.', 'success');
    } catch (err) {
      addToast(err instanceof Error ? err.message : 'Password reset failed', 'error');
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-5 w-5 text-[var(--accent-text)]" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-[var(--text-main)]">
            Password Recovery
          </h1>
        </div>

        {resetDone ? (
          <div role="status" className="mt-6 space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
              <p className="text-sm text-[var(--text-main)]">
                Your password has been reset and previous sessions have been revoked.
              </p>
            </div>
            <Link
              to="/account"
              className="inline-flex w-full items-center justify-center rounded-xl bg-[var(--brand-solid)] px-5 py-2.5 text-sm font-semibold text-[var(--brand-solid-text)] hover:bg-[var(--brand-solid-hover)]"
            >
              Sign In with New Password
            </Link>
          </div>
        ) : token.trim() ? (
          <form
            ref={resetFormRef}
            noValidate
            onSubmit={handleResetSubmit}
            className="mt-6 space-y-4"
          >
            <p className="text-xs text-[var(--text-muted)]">
              Choose a new password for your Vanguard Atelier account.
            </p>

            <FormField
              label="Reset Token"
              required
              error={resetSubmitted || resetTouched.token ? resetErrors.token : ''}
            >
              {(props) => (
                <TextInput
                  {...props}
                  type="text"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  onBlur={() => setResetTouched((p) => ({ ...p, token: true }))}
                />
              )}
            </FormField>

            <FormField
              label="New Password"
              hint="Minimum 6 characters."
              required
              error={resetSubmitted || resetTouched.password ? resetErrors.password : ''}
            >
              {(props) => (
                <TextInput
                  {...props}
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setResetTouched((p) => ({ ...p, password: true }))}
                />
              )}
            </FormField>

            <FormField
              label="Confirm New Password"
              required
              error={resetSubmitted || resetTouched.confirm ? resetErrors.confirm : ''}
            >
              {(props) => (
                <TextInput
                  {...props}
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onBlur={() => setResetTouched((p) => ({ ...p, confirm: true }))}
                />
              )}
            </FormField>

            <Button type="submit" fullWidth loading={resetBusy}>
              {resetBusy ? 'Resetting password...' : 'Reset Password'}
            </Button>
          </form>
        ) : (
          <form
            ref={requestFormRef}
            noValidate
            onSubmit={handleRequestSubmit}
            className="mt-6 space-y-4"
          >
            <p className="text-xs text-[var(--text-muted)]">
              Enter your registered email address to receive a single-use password reset link.
            </p>

            <FormField
              label="Account Email"
              hint="Format: you@example.com"
              required
              error={requestSubmitted || requestTouched ? emailError : ''}
            >
              {(props) => (
                <TextInput
                  {...props}
                  type="email"
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={requestEmail}
                  onChange={(e) => setRequestEmail(e.target.value)}
                  onBlur={() => setRequestTouched(true)}
                />
              )}
            </FormField>

            <Button type="submit" fullWidth loading={requestBusy}>
              {requestBusy ? 'Generating link...' : 'Send Reset Link'}
            </Button>

            {requestMsg && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-main)]"
              >
                <p>{requestMsg}</p>
                {previewUrl && (
                  <Link
                    to={previewUrl}
                    className="mt-2 inline-block font-semibold text-[var(--accent-text)] hover:underline"
                  >
                    Open Dev Reset Link →
                  </Link>
                )}
              </div>
            )}
          </form>
        )}

        <div className="mt-6 border-t border-[var(--border-subtle)] pt-4 text-center">
          <Link to="/account" className="text-xs font-medium text-[var(--accent-text)] hover:underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
