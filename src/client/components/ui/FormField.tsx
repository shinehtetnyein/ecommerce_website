import React, { useId } from 'react';
import { AlertCircle } from 'lucide-react';

export const CONTROL_BASE_CLASS =
  'field-control w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)]/75 transition-colors disabled:cursor-not-allowed disabled:opacity-60';

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: (controlProps: {
    id: string;
    'aria-invalid': 'true' | 'false';
    'aria-describedby'?: string;
    required?: boolean;
  }) => React.ReactNode;
}

export function FormField({
  label,
  htmlFor,
  required,
  hint,
  error,
  className = '',
  children,
}: FormFieldProps) {
  const autoId = useId();
  const id = htmlFor || autoId;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = `${id}-error`;
  const hasError = Boolean(error && error.trim() !== '');

  const describedBy = [hintId, hasError ? errorId : undefined]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className="mb-1 block text-xs font-medium text-[var(--text-muted)]"
      >
        {label}
        {required && (
          <span aria-hidden="true" className="ml-0.5 text-[#DC2626]">
            *
          </span>
        )}
      </label>
      {hint && (
        <p id={hintId} className="mb-1.5 text-xs text-[var(--text-muted)]">
          {hint}
        </p>
      )}
      {children({
        id,
        'aria-invalid': hasError ? 'true' : 'false',
        'aria-describedby': describedBy,
        required,
      })}
      {hasError && (
        <p
          id={errorId}
          className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--danger-text)]"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            <span className="visually-hidden">Error: </span>
            {error}
          </span>
        </p>
      )}
    </div>
  );
}

export function TextInput({
  className = '',
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${CONTROL_BASE_CLASS} ${className}`} {...props} />;
}

export function SelectInput({
  className = '',
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`${CONTROL_BASE_CLASS} ${className}`} {...props} />;
}

export function TextArea({
  className = '',
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${CONTROL_BASE_CLASS} ${className}`} {...props} />;
}
