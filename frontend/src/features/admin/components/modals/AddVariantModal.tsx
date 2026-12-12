import React, { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../../components/common/AppButton';
import { Dialog } from '../../../../components/common/Dialog';
import { FormField, SelectInput, TextInput } from '../../../../components/common/AppInput';
import { focusFirstInvalidControl } from '../../../../utils/validation';
import type { Product } from '../../../../types';
import type { NewVariantFormState } from '../../types';

interface AddVariantModalProps {
  open: boolean;
  products: Product[];
  form: NewVariantFormState;
  submitting: boolean;
  apiError: string | null;
  onChange: (next: NewVariantFormState) => void;
  onClose: () => void;
  onSubmit: () => Promise<void>;
}

export function AddVariantModal({
  open,
  products,
  form,
  submitting,
  apiError,
  onChange,
  onClose,
  onSubmit,
}: AddVariantModalProps) {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const hexId = useId();

  useEffect(() => {
    if (!open) {
      setTouched({});
      setSubmitted(false);
    }
  }, [open]);

  const stockNum = Number(form.stock_qty);
  const rawErrors = {
    product_id: !form.product_id ? 'Select a laptop model.' : '',
    color: form.color.trim().length < 2 ? 'Enter a finish color name.' : '',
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
    if (rawErrors.product_id || rawErrors.color || rawErrors.stock_qty) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(formRef.current));
      return;
    }
    await onSubmit();
  };

  return (
    <Dialog
      open={open}
      onClose={submitting ? () => undefined : onClose}
      title="Add Finish Variant"
      closedby="closerequest"
      maxWidthClass="max-w-md"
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

        <FormField label="Laptop Model" required error={getError('product_id')}>
          {(props) => (
            <SelectInput
              {...props}
              value={form.product_id}
              onChange={(e) => onChange({ ...form, product_id: e.target.value })}
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </SelectInput>
          )}
        </FormField>

        <FormField label="Color Name" required error={getError('color')}>
          {(props) => (
            <TextInput
              {...props}
              autoFocus
              type="text"
              value={form.color}
              onChange={(e) => onChange({ ...form, color: e.target.value })}
              onBlur={() => setTouched((p) => ({ ...p, color: true }))}
              placeholder="e.g. Graphite Matte"
            />
          )}
        </FormField>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor={hexId}
              className="mb-1 block text-xs font-medium text-[var(--text-muted)]"
            >
              Swatch Hex
            </label>
            <input
              id={hexId}
              type="color"
              value={form.hex}
              onChange={(e) => onChange({ ...form, hex: e.target.value })}
              className="h-10 w-full cursor-pointer rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1"
            />
          </div>

          <FormField label="Stock Qty" required error={getError('stock_qty')}>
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
            {submitting ? 'Adding...' : 'Add Variant'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
