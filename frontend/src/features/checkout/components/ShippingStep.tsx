import React, { useRef, useState } from 'react';
import { Button } from '../../../components/common/AppButton';
import { FormField, TextInput } from '../../../components/common/AppInput';
import { focusFirstInvalidControl, isValidPostalCode } from '../../../utils/validation';
import type { SavedAddress } from '../../../types';

interface ShippingStepProps {
  savedAddresses: SavedAddress[];
  address: string;
  city: string;
  region: string;
  postalCode: string;
  onSelectSavedAddress: (addr: SavedAddress) => void;
  onAddressChange: (val: string) => void;
  onCityChange: (val: string) => void;
  onRegionChange: (val: string) => void;
  onPostalCodeChange: (val: string) => void;
  onBack: () => void;
  onNext: () => void;
}

export function ShippingStep({
  savedAddresses,
  address,
  city,
  region,
  postalCode,
  onSelectSavedAddress,
  onAddressChange,
  onCityChange,
  onRegionChange,
  onPostalCodeChange,
  onBack,
  onNext,
}: ShippingStepProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);

  const rawErrors = {
    address: address.trim().length < 4 ? 'Enter a street address (at least 4 characters).' : '',
    city: city.trim().length < 2 ? 'Enter your city.' : '',
    region: region.trim().length < 2 ? 'Enter your state or region.' : '',
    postalCode:
      postalCode.trim() && !isValidPostalCode(postalCode)
        ? 'Enter a valid postal code (3–12 alphanumeric characters).'
        : '',
  };

  const getError = (key: keyof typeof rawErrors) =>
    submitted || touched[key] ? rawErrors[key] : '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (rawErrors.address || rawErrors.city || rawErrors.region || rawErrors.postalCode) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(formRef.current));
      return;
    }
    onNext();
  };

  return (
    <form ref={formRef} noValidate onSubmit={handleSubmit} className="space-y-4">
      <h2 className="font-display text-lg font-semibold text-[var(--text-main)]">
        2. Shipping Information
      </h2>

      {savedAddresses.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-[var(--text-muted)]">Saved Addresses</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {savedAddresses.map((addr) => (
              <button
                key={addr.id}
                type="button"
                onClick={() => onSelectSavedAddress(addr)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-left text-xs transition-colors hover:border-[var(--text-main)]"
              >
                <p className="font-semibold text-[var(--text-main)]">{addr.label}</p>
                <p className="text-[var(--text-muted)]">
                  {addr.address}, {addr.city}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      <FormField label="Street Address" required error={getError('address')}>
        {(props) => (
          <TextInput
            {...props}
            type="text"
            autoComplete="street-address"
            value={address}
            onChange={(e) => onAddressChange(e.target.value)}
            onBlur={() => setTouched((p) => ({ ...p, address: true }))}
            placeholder="742 Evergreen Terrace, Suite 4B"
          />
        )}
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FormField label="City" required error={getError('city')}>
          {(props) => (
            <TextInput
              {...props}
              type="text"
              autoComplete="address-level2"
              value={city}
              onChange={(e) => onCityChange(e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, city: true }))}
              placeholder="San Francisco"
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
              onChange={(e) => onRegionChange(e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, region: true }))}
              placeholder="California"
            />
          )}
        </FormField>
        <FormField label="Postal Code" error={getError('postalCode')}>
          {(props) => (
            <TextInput
              {...props}
              type="text"
              autoComplete="postal-code"
              value={postalCode}
              onChange={(e) => onPostalCodeChange(e.target.value)}
              onBlur={() => setTouched((p) => ({ ...p, postalCode: true }))}
              placeholder="94107"
            />
          )}
        </FormField>
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button type="submit">Continue to Delivery</Button>
      </div>
    </form>
  );
}
