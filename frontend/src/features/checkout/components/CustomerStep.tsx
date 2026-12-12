import React, { useRef, useState } from 'react';
import { Button } from '../../../components/common/AppButton';
import { FormField, TextInput } from '../../../components/common/AppInput';
import {
  focusFirstInvalidControl,
  isValidEmailFormat,
  isValidPhoneFormat,
} from '../../../utils/validation';

interface CustomerStepProps {
  customerName: string;
  customerEmail: string;
  phone: string;
  onNameChange: (val: string) => void;
  onEmailChange: (val: string) => void;
  onPhoneChange: (val: string) => void;
  onNext: () => void;
}

export function CustomerStep({
  customerName,
  customerEmail,
  phone,
  onNameChange,
  onEmailChange,
  onPhoneChange,
  onNext,
}: CustomerStepProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  const rawErrors = {
    name: customerName.trim().length < 2 ? 'Enter your full name (at least 2 characters).' : '',
    email: !isValidEmailFormat(customerEmail)
      ? 'Enter an email address in the format you@example.com.'
      : '',
    phone: !isValidPhoneFormat(phone)
      ? 'Enter a valid phone number (7–20 digits or + / - characters).'
      : '',
  };

  const getError = (key: keyof typeof rawErrors) =>
    submitted || touched[key] ? rawErrors[key] : '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (rawErrors.name || rawErrors.email || rawErrors.phone) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(formRef.current));
      return;
    }
    onNext();
  };

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="space-y-4">
      <h2 className="font-display text-lg font-semibold text-[var(--text-main)]">
        1. Customer Information
      </h2>
      <p className="text-xs text-[var(--text-muted)]">Fields marked * are required.</p>

      <FormField label="Full Name" required error={getError('name')}>
        {(props) => (
          <TextInput
            {...props}
            type="text"
            autoComplete="name"
            value={customerName}
            onChange={(e) => onNameChange(e.target.value)}
            onBlur={() => setTouched((p) => ({ ...p, name: true }))}
            placeholder="Alex Morgan"
          />
        )}
      </FormField>

      <FormField
        label="Email Address"
        hint="Used for order updates and tracking lookup."
        required
        error={getError('email')}
      >
        {(props) => (
          <TextInput
            {...props}
            type="email"
            autoComplete="email"
            value={customerEmail}
            onChange={(e) => onEmailChange(e.target.value)}
            onBlur={() => setTouched((p) => ({ ...p, email: true }))}
            placeholder="alex@example.com"
          />
        )}
      </FormField>

      <FormField label="Phone Number" required error={getError('phone')}>
        {(props) => (
          <TextInput
            {...props}
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => onPhoneChange(e.target.value)}
            onBlur={() => setTouched((p) => ({ ...p, phone: true }))}
            placeholder="+1 (415) 555-0142"
          />
        )}
      </FormField>

      <div className="pt-2">
        <Button type="submit">Continue to Shipping</Button>
      </div>
    </form>
  );
}
