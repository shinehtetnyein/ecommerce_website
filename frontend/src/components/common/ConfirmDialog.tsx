import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { AppButton } from './AppButton';
import { Dialog } from './Dialog';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={loading ? () => undefined : onCancel}
      title={title}
      closedby="closerequest"
      maxWidthClass="max-w-md"
    >
      <div className="p-6">
        <div className="flex items-start gap-3.5">
          {tone === 'danger' && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--danger-bg)] text-[var(--danger-text)]">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
          )}
          <p className="text-sm leading-relaxed text-[var(--text-muted)]">
            {description}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <AppButton
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={loading}
            autoFocus
          >
            {cancelLabel}
          </AppButton>
          <AppButton
            type="button"
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </AppButton>
        </div>
      </div>
    </Dialog>
  );
}
