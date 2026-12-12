import React, { useEffect, useRef, useState } from 'react';
import { Button } from '../../../components/common/AppButton';
import { FormField, TextInput } from '../../../components/common/AppInput';
import { ThemeSelector } from '../../../components/common/ThemeToggle';
import {
  focusFirstInvalidControl,
  isValidEmailFormat,
  isValidPhoneFormat,
} from '../../../utils/validation';
import type { User } from '../../../types';

interface ProfileTabProps {
  user: User;
  onSaveProfile: (name: string, email: string, phone: string) => Promise<void>;
}

export function ProfileTab({ user, onSaveProfile }: ProfileTabProps) {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone || '');
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
    setPhone(user.phone || '');
  }, [user]);

  const rawErrors = {
    name: name.trim().length < 2 ? 'Enter your full name (at least 2 characters).' : '',
    email: !isValidEmailFormat(email)
      ? 'Enter an email address in the format you@example.com.'
      : '',
    phone:
      phone.trim() && !isValidPhoneFormat(phone)
        ? 'Enter a valid phone number.'
        : '',
  };

  const getError = (key: keyof typeof rawErrors) =>
    submitted || touched[key] ? rawErrors[key] : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (rawErrors.name || rawErrors.email || rawErrors.phone) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(formRef.current));
      return;
    }
    setSaving(true);
    try {
      await onSaveProfile(name.trim(), email.trim(), phone.trim());
    } finally {
      setSaving(false);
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
          Account Information
        </h2>

        <FormField label="Full Name" required error={getError('name')}>
          {(props) => (
            <TextInput
              {...props}
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, name: true }))}
            />
          )}
        </FormField>

        <FormField label="Email Address" required error={getError('email')}>
          {(props) => (
            <TextInput
              {...props}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, email: true }))}
            />
          )}
        </FormField>

        <FormField label="Phone Number" error={getError('phone')}>
          {(props) => (
            <TextInput
              {...props}
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, phone: true }))}
            />
          )}
        </FormField>

        <Button type="submit" loading={saving}>
          {saving ? 'Saving...' : 'Save Changes'}
        </Button>
      </form>

      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <h3 className="font-display text-base font-semibold text-[var(--text-main)]">
          Appearance
        </h3>
        <p className="text-xs text-[var(--text-muted)]">
          Follow your operating system setting or lock Light / Dark mode across Vanguard Atelier.
        </p>
        <ThemeSelector />
      </div>
    </div>
  );
}
