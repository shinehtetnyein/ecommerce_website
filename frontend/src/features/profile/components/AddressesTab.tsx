import React, { useId, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { EmptyState } from '../../../components/common/EmptyState';
import { Button } from '../../../components/common/AppButton';
import { FormField, TextInput } from '../../../components/common/AppInput';
import {
  focusFirstInvalidControl,
  isValidPhoneFormat,
  isValidPostalCode,
} from '../../../utils/validation';
import type { SavedAddress } from '../../../types';

interface AddressesTabProps {
  addresses: SavedAddress[];
  onAddAddress: (input: {
    label: string;
    recipient: string;
    phone: string;
    address: string;
    city: string;
    region: string;
    postalCode: string;
    isDefault: boolean;
  }) => Promise<boolean>;
  onDeleteAddress: (address: SavedAddress) => void;
}

export function AddressesTab({
  addresses,
  onAddAddress,
  onDeleteAddress,
}: AddressesTabProps) {
  const [label, setLabel] = useState('');
  const [recipient, setRecipient] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [region, setRegion] = useState('');
  const [postal, setPostal] = useState('');
  const [isDefault, setIsDefault] = useState(true);
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const defaultCheckId = useId();

  const rawErrors = {
    label: label.trim().length < 2 ? 'Enter an address label (e.g., Home, Studio).' : '',
    recipient: recipient.trim().length < 2 ? 'Enter the recipient name.' : '',
    phone: !isValidPhoneFormat(phone) ? 'Enter a valid phone number.' : '',
    street: street.trim().length < 4 ? 'Enter the street address.' : '',
    city: city.trim().length < 2 ? 'Enter the city.' : '',
    region: region.trim().length < 2 ? 'Enter the state or region.' : '',
    postal:
      postal.trim() && !isValidPostalCode(postal)
        ? 'Enter a valid postal code.'
        : '',
  };

  const getError = (key: keyof typeof rawErrors) =>
    submitted || touched[key] ? rawErrors[key] : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (
      rawErrors.label ||
      rawErrors.recipient ||
      rawErrors.phone ||
      rawErrors.street ||
      rawErrors.city ||
      rawErrors.region ||
      rawErrors.postal
    ) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(formRef.current));
      return;
    }

    setSaving(true);
    try {
      const ok = await onAddAddress({
        label: label.trim(),
        recipient: recipient.trim(),
        phone: phone.trim(),
        address: street.trim(),
        city: city.trim(),
        region: region.trim(),
        postalCode: postal.trim(),
        isDefault,
      });
      if (ok) {
        setLabel('');
        setRecipient('');
        setPhone('');
        setStreet('');
        setCity('');
        setRegion('');
        setPostal('');
        setTouched({});
        setSubmitted(false);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="font-display text-xl font-bold text-[var(--text-main)]">
        Saved Shipping Addresses
      </h2>

      {addresses.length === 0 ? (
        <EmptyState
          title="No saved addresses yet"
          description="Save a shipping address below to pre-fill checkout in one click."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-sm font-semibold text-[var(--text-main)]">
                    {addr.label}
                  </p>
                  {addr.isDefault && (
                    <span className="text-xs font-medium text-[var(--accent-text)]">Default</span>
                  )}
                </div>
                <p className="mt-2 text-sm text-[var(--text-main)]">{addr.recipient}</p>
                <p className="text-xs text-[var(--text-muted)]">{addr.address}</p>
                <p className="text-xs text-[var(--text-muted)]">
                  {addr.city}, {addr.region} {addr.postalCode}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">{addr.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => onDeleteAddress(addr)}
                className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[var(--danger-text)] hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-6"
      >
        <h3 className="font-display text-sm font-semibold text-[var(--text-main)]">
          Add New Address
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Label" required error={getError('label')}>
            {(props) => (
              <TextInput
                {...props}
                type="text"
                placeholder="Home, Studio..."
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                onBlur={() => setTouched((p) => ({ ...p, label: true }))}
              />
            )}
          </FormField>

          <FormField label="Recipient Name" required error={getError('recipient')}>
            {(props) => (
              <TextInput
                {...props}
                type="text"
                autoComplete="name"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                onBlur={() => setTouched((p) => ({ ...p, recipient: true }))}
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
                onChange={(e) => setPhone(e.target.value)}
                onBlur={() => setTouched((p) => ({ ...p, phone: true }))}
              />
            )}
          </FormField>

          <FormField label="Street Address" required error={getError('street')}>
            {(props) => (
              <TextInput
                {...props}
                type="text"
                autoComplete="street-address"
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                onBlur={() => setTouched((p) => ({ ...p, street: true }))}
              />
            )}
          </FormField>

          <FormField label="City" required error={getError('city')}>
            {(props) => (
              <TextInput
                {...props}
                type="text"
                autoComplete="address-level2"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                onBlur={() => setTouched((p) => ({ ...p, city: true }))}
              />
            )}
          </FormField>

          <FormField label="State / Region" required error={getError('region')}>
            {(props) => (
              <TextInput
                {...props}
                type="text"
                autoComplete="address-level1"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                onBlur={() => setTouched((p) => ({ ...p, region: true }))}
              />
            )}
          </FormField>

          <FormField label="Postal Code" error={getError('postal')}>
            {(props) => (
              <TextInput
                {...props}
                type="text"
                autoComplete="postal-code"
                value={postal}
                onChange={(e) => setPostal(e.target.value)}
                onBlur={() => setTouched((p) => ({ ...p, postal: true }))}
              />
            )}
          </FormField>
        </div>

        <label htmlFor={defaultCheckId} className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-main)]">
          <input
            id={defaultCheckId}
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
            className="h-4 w-4 rounded border-[var(--border-strong)]"
          />
          Set as default shipping address
        </label>

        <div>
          <Button type="submit" loading={saving}>
            {saving ? 'Saving Address...' : 'Save Address'}
          </Button>
        </div>
      </form>
    </div>
  );
}
