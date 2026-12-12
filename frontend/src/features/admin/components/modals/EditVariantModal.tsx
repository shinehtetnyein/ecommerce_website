import React, { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../../components/common/AppButton';
import { Dialog } from '../../../../components/common/Dialog';
import { FormField, TextInput } from '../../../../components/common/AppInput';
import { focusFirstInvalidControl } from '../../../../utils/validation';
import type { AdminVariantRow } from '../../../../types';
import type { EditVariantFormState } from '../../types';

interface EditVariantModalProps {
  variant: AdminVariantRow | null;
  form: EditVariantFormState;
  submitting: boolean;
  apiError: string | null;
  onChange: (next: EditVariantFormState) => void;
  onClose: () => void;
  onSubmit: () => Promise<void>;
}

export function EditVariantModal({
  variant,
  form,
  submitting,
  apiError,
  onChange,
  onClose,
  onSubmit,
}: EditVariantModalProps) {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const hexId = useId();

  useEffect(() => {
    setTouched({});
    setSubmitted(false);
  }, [variant?.pd_id]);

  const priceNum = Number(form.price);
  const stockNum = Number(form.stock_qty);
  const rawErrors = {
    name: form.name.trim().length < 2 ? 'Enter product name.' : '',
    category: form.category.trim().length < 2 ? 'Enter category.' : '',
    brand: form.brand.trim().length < 2 ? 'Enter brand.' : '',
    price: Number.isNaN(priceNum) || priceNum <= 0 ? 'Price must be greater than $0.' : '',
    color: form.color.trim().length < 2 ? 'Enter finish color name.' : '',
    stock_qty:
      form.stock_qty === '' || Number.isNaN(stockNum) || stockNum < 0
        ? 'Stock must be 0 or greater.'
        : '',
  };

  const getError = (key: keyof typeof rawErrors) =>
    submitted || touched[key] ? rawErrors[key] : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (
      rawErrors.name ||
      rawErrors.category ||
      rawErrors.brand ||
      rawErrors.price ||
      rawErrors.color ||
      rawErrors.stock_qty
    ) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(formRef.current));
      return;
    }
    await onSubmit();
  };

  return (
    <Dialog
      open={Boolean(variant)}
      onClose={submitting ? () => undefined : onClose}
      title="Edit SKU Variant"
      closedby="closerequest"
      maxWidthClass="max-w-lg"
    >
      <form ref={formRef} noValidate onSubmit={handleSubmit} className="space-y-4 p-6">
        {apiError && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-xs font-medium text-[var(--danger-text)]"
          >
            {apiError}
          </div>
        )}

        <FormField label="Product Name" required error={getError('name')}>
          {(props) => (
            <TextInput
              {...props}
              autoFocus
              type="text"
              value={form.name}
              onChange={(e) => onChange({ ...form, name: e.target.value })}
              onBlur={() => setTouched((p) => ({ ...p, name: true }))}
            />
          )}
        </FormField>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FormField label="Category" required error={getError('category')}>
            {(props) => (
              <TextInput
                {...props}
                type="text"
                value={form.category}
                onChange={(e) => onChange({ ...form, category: e.target.value })}
                onBlur={() => setTouched((p) => ({ ...p, category: true }))}
              />
            )}
          </FormField>

          <FormField label="Brand" required error={getError('brand')}>
            {(props) => (
              <TextInput
                {...props}
                type="text"
                value={form.brand}
                onChange={(e) => onChange({ ...form, brand: e.target.value })}
                onBlur={() => setTouched((p) => ({ ...p, brand: true }))}
              />
            )}
          </FormField>

          <FormField label="Price ($)" required error={getError('price')}>
            {(props) => (
              <TextInput
                {...props}
                type="number"
                min={1}
                value={form.price}
                onChange={(e) => onChange({ ...form, price: e.target.value })}
                onBlur={() => setTouched((p) => ({ ...p, price: true }))}
              />
            )}
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <FormField
            label="Finish Color"
            required
            error={getError('color')}
            className="sm:col-span-2"
          >
            {(props) => (
              <TextInput
                {...props}
                type="text"
                value={form.color}
                onChange={(e) => onChange({ ...form, color: e.target.value })}
                onBlur={() => setTouched((p) => ({ ...p, color: true }))}
              />
            )}
          </FormField>

          <div>
            <label
              htmlFor={hexId}
              className="mb-1 block text-xs font-medium text-[var(--text-muted)]"
            >
              Hex
            </label>
            <input
              id={hexId}
              type="color"
              value={form.hex}
              onChange={(e) => onChange({ ...form, hex: e.target.value })}
              className="h-10 w-full cursor-pointer rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1"
            />
          </div>

          <FormField label="Stock" required error={getError('stock_qty')}>
            {(props) => (
              <TextInput
                {...props}
                type="number"
                min={0}
                value={form.stock_qty}
                onChange={(e) => onChange({ ...form, stock_qty: e.target.value })}
                onBlur={() => setTouched((p) => ({ ...p, stock_qty: true }))}
              />
            )}
          </FormField>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {submitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
