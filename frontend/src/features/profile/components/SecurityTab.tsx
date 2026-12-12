import React, { useRef, useState } from 'react';
import { LogOut } from 'lucide-react';
import { Button } from '../../../components/common/AppButton';
import { FormField, TextInput } from '../../../components/common/AppInput';
import { focusFirstInvalidControl } from '../../../utils/validation';

interface SecurityTabProps {
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
  onLogoutAll: () => Promise<void>;
}

export function SecurityTab({ onChangePassword, onLogoutAll }: SecurityTabProps) {
  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [saving, setSaving] = useState(false);
  const [revokingAll, setRevokingAll] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const rawErrors = {
    currPass: currPass.length === 0 ? 'Enter your current password.' : '',
    newPass:
      newPass.length < 6
        ? 'New password must be at least 6 characters.'
        : currPass && newPass === currPass
          ? 'New password must differ from your current password.'
          : '',
    confirmPass:
      confirmPass !== newPass || confirmPass.length === 0
        ? 'Passwords must match.'
        : '',
  };

  const getError = (key: keyof typeof rawErrors) =>
    submitted || touched[key] ? rawErrors[key] : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (rawErrors.currPass || rawErrors.newPass || rawErrors.confirmPass) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(formRef.current));
      return;
    }

    setSaving(true);
    try {
      const ok = await onChangePassword(currPass, newPass);
      if (ok) {
        setCurrPass('');
        setNewPass('');
        setConfirmPass('');
        setTouched({});
        setSubmitted(false);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleLogoutAllClick = async () => {
    setRevokingAll(true);
    try {
      await onLogoutAll();
    } finally {
      setRevokingAll(false);
    }
  };

  return (
    <div className="max-w-lg space-y-6">
      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <h2 className="font-display text-xl font-bold text-[var(--text-main)]">
          Password Management
        </h2>

        <FormField label="Current Password" required error={getError('currPass')}>
          {(props) => (
            <TextInput
              {...props}
              type="password"
              autoComplete="current-password"
              value={currPass}
              onChange={(e) => setCurrPass(e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, currPass: true }))}
            />
          )}
        </FormField>

        <FormField
          label="New Password"
          hint="Must be at least 6 characters and differ from current password."
          required
          error={getError('newPass')}
        >
          {(props) => (
            <TextInput
              {...props}
              type="password"
              autoComplete="new-password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, newPass: true }))}
            />
          )}
        </FormField>

        <FormField label="Confirm New Password" required error={getError('confirmPass')}>
          {(props) => (
            <TextInput
              {...props}
              type="password"
              autoComplete="new-password"
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, confirmPass: true }))}
            />
          )}
        </FormField>

        <Button type="submit" loading={saving}>
          {saving ? 'Updating...' : 'Update Password'}
        </Button>
      </form>

      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <h2 className="font-display text-lg font-bold text-[var(--text-main)]">
          Active Sessions & Tokens
        </h2>
        <p className="text-xs leading-relaxed text-[var(--text-muted)]">
          If you signed in on a shared browser or want to invalidate all existing API Bearer tokens
          and sessions immediately, sign out across every device.
        </p>
        <Button
          type="button"
          variant="secondary"
          loading={revokingAll}
          onClick={handleLogoutAllClick}
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          {revokingAll ? 'Revoking sessions...' : 'Sign Out All Devices'}
        </Button>
      </div>
    </div>
  );
}
