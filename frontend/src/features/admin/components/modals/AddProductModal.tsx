import React, { useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../../../components/common/AppButton';
import { Dialog } from '../../../../components/common/Dialog';
import { FormField, SelectInput, TextArea, TextInput } from '../../../../components/common/AppInput';
import { focusFirstInvalidControl } from '../../../../utils/validation';
import type { NewProductFormState } from '../../types';

interface AddProductModalProps {
  open: boolean;
  form: NewProductFormState;
  submitting: boolean;
  apiError: string | null;
  onChange: (next: NewProductFormState) => void;
  onFileChange: (file: File | null) => void;
  onClose: () => void;
  onSubmit: () => Promise<void>;
}

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function AddProductModal({
  open,
  form,
  submitting,
  apiError,
  onChange,
  onFileChange,
  onClose,
  onSubmit,
}: AddProductModalProps) {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [fileError, setFileError] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  const hexInputId = useId();
  const fileInputId = useId();

  useEffect(() => {
    if (!open) {
      setTouched({});
      setSubmitted(false);
      setFileError('');
    }
  }, [open]);

  const priceNum = Number(form.price);
  const origNum = form.originalPrice ? Number(form.originalPrice) : null;
  const stockNum = Number(form.stock_qty);

  const rawErrors = {
    name: form.name.trim().length < 2 ? 'Enter the laptop product name.' : '',
    brand: form.brand.trim().length < 2 ? 'Enter the brand or product line.' : '',
    price: Number.isNaN(priceNum) || priceNum <= 0 ? 'Price must be greater than $0.' : '',
    originalPrice:
      origNum !== null && (Number.isNaN(origNum) || origNum <= priceNum)
        ? 'Compare-at price must be greater than current price.'
        : '',
    color: form.color.trim().length < 2 ? 'Enter an initial finish name.' : '',
    stock_qty:
      form.stock_qty === '' || Number.isNaN(stockNum) || stockNum < 0
        ? 'Stock must be 0 or greater.'
        : '',
  };

  const getError = (key: keyof typeof rawErrors) =>
    submitted || touched[key] ? rawErrors[key] : '';

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setFileError('');
      onFileChange(null);
      return;
    }
    if (!file.type.startsWith('image/')) {
      setFileError('Please select a valid image file (PNG, JPG, WebP).');
      onFileChange(null);
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setFileError('Image size must be 5 MB or smaller.');
      onFileChange(null);
      return;
    }
    setFileError('');
    onFileChange(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (
      rawErrors.name ||
      rawErrors.brand ||
      rawErrors.price ||
      rawErrors.originalPrice ||
      rawErrors.color ||
      rawErrors.stock_qty ||
      fileError
    ) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(formRef.current));
      return;
    }
    await onSubmit();
  };

  return (
    <Dialog
      open={open}
      onClose={submitting ? () => undefined : onClose}
      title="Publish New Laptop"
      closedby="closerequest"
      maxWidthClass="max-w-2xl"
    >
      <form ref={formRef} noValidate onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
        {apiError && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] px-4 py-3 text-xs font-medium text-[var(--danger-text)] sm:col-span-2"
          >
            {apiError}
          </div>
        )}

        <FormField
          label="Product Name"
          required
          error={getError('name')}
          className="sm:col-span-2"
        >
          {(props) => (
            <TextInput
              {...props}
              autoFocus
              type="text"
              value={form.name}
              onChange={(e) => onChange({ ...form, name: e.target.value })}
              onBlur={() => setTouched((p) => ({ ...p, name: true }))}
              placeholder="e.g. Dell XPS 16 9640"
            />
          )}
        </FormField>

        <FormField label="Category">
          {(props) => (
            <SelectInput
              {...props}
              value={form.category}
              onChange={(e) => onChange({ ...form, category: e.target.value })}
            >
              <option value="Ultrabooks">Ultrabooks</option>
              <option value="Gaming">Gaming</option>
              <option value="Business">Business</option>
              <option value="Everyday">Everyday</option>
            </SelectInput>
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

        <FormField
          label="Compare-at Price ($)"
          hint="Optional original MSRP to display savings."
          error={getError('originalPrice')}
        >
          {(props) => (
            <TextInput
              {...props}
              type="number"
              min={1}
              value={form.originalPrice}
              onChange={(e) => onChange({ ...form, originalPrice: e.target.value })}
              onBlur={() => setTouched((p) => ({ ...p, originalPrice: true }))}
            />
          )}
        </FormField>

        <FormField label="Initial Finish" required error={getError('color')}>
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

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor={hexInputId}
              className="mb-1 block text-xs font-medium text-[var(--text-muted)]"
            >
              Swatch Hex
            </label>
            <input
              id={hexInputId}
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

        <FormField label="Processor">
          {(props) => (
            <TextInput
              {...props}
              type="text"
              value={form.processor}
              onChange={(e) => onChange({ ...form, processor: e.target.value })}
            />
          )}
        </FormField>

        <FormField label="Memory">
          {(props) => (
            <TextInput
              {...props}
              type="text"
              value={form.memory}
              onChange={(e) => onChange({ ...form, memory: e.target.value })}
            />
          )}
        </FormField>

        <FormField label="Description" className="sm:col-span-2">
          {(props) => (
            <TextArea
              {...props}
              rows={2}
              value={form.description}
              onChange={(e) => onChange({ ...form, description: e.target.value })}
            />
          )}
        </FormField>

        <div className="sm:col-span-2">
          <label
            htmlFor={fileInputId}
            className="mb-1 block text-xs font-medium text-[var(--text-muted)]"
          >
            Product Photography (optional, max 5 MB)
          </label>
          <input
            id={fileInputId}
            type="file"
            accept="image/*"
            aria-invalid={fileError ? 'true' : 'false'}
            onChange={handleFilePick}
            className="block w-full text-xs text-[var(--text-muted)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--bg-muted)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[var(--text-main)]"
          />
          {fileError && (
            <p className="mt-1 text-xs font-medium text-[var(--danger-text)]">{fileError}</p>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-2 sm:col-span-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {submitting ? 'Publishing...' : 'Publish Product'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
