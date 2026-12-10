import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}

interface ToastViewportProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
  onPause: (id: number) => void;
  onResume: (id: number) => void;
}

export function ToastViewport({
  toasts,
  onDismiss,
  onPause,
  onResume,
}: ToastViewportProps) {
  return (
    <section
      aria-label="Notifications"
      className="pointer-events-none fixed bottom-4 right-4 left-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:max-w-sm"
    >
      <div aria-live="polite" className="visually-hidden">
        {toasts.length > 0 ? toasts[toasts.length - 1].text : ''}
      </div>

      {toasts.map((t) => {
        const icon =
          t.tone === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : t.tone === 'info' ? (
            <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          );

        const toneStyle =
          t.tone === 'error'
            ? 'border-[#DC2626]/30 bg-[#DC2626] text-white'
            : t.tone === 'info'
              ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-main)]'
              : 'border-transparent bg-[var(--brand-solid)] text-[var(--brand-solid-text)]';

        return (
          <div
            key={t.id}
            onMouseEnter={() => onPause(t.id)}
            onMouseLeave={() => onResume(t.id)}
            onFocusCapture={() => onPause(t.id)}
            onBlurCapture={() => onResume(t.id)}
            className={`pointer-events-auto flex w-full items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg transition-opacity sm:w-auto sm:min-w-[260px] ${toneStyle}`}
          >
            {icon}
            <span className="flex-1">{t.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 opacity-75 transition-opacity hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </section>
  );
}
