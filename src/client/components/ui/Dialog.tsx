import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  hideHeader?: boolean;
  variant?: 'center' | 'drawer-right' | 'drawer-left';
  closedby?: 'any' | 'closerequest' | 'none';
  maxWidthClass?: string;
  children: React.ReactNode;
}

let cachedDisplayTransitionSupport: boolean | undefined;

function canTransitionDisplay(): boolean {
  if (cachedDisplayTransitionSupport !== undefined) {
    return cachedDisplayTransitionSupport;
  }
  if (
    typeof window === 'undefined' ||
    !window.CSS?.supports?.('transition-behavior', 'allow-discrete') ||
    !document.body
  ) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  void getComputedStyle(probe).display;
  probe.style.display = 'none';
  cachedDisplayTransitionSupport = getComputedStyle(probe).display === 'block';
  probe.remove();
  return cachedDisplayTransitionSupport;
}

function supportsTopLayerExit(): boolean {
  return Boolean(
    typeof window !== 'undefined' &&
      window.CSS?.supports?.('overlay', 'auto') &&
      canTransitionDisplay()
  );
}

async function waitForDialogAnimations(dialog: HTMLDialogElement): Promise<void> {
  const animations = dialog.getAnimations({ subtree: true });
  if (animations.length === 0) return;
  await Promise.race([
    Promise.allSettled(animations.map((a) => a.finished)),
    new Promise<void>((resolve) => window.setTimeout(resolve, 450)),
  ]);
}

export function Dialog({
  open,
  onClose,
  title,
  hideHeader = false,
  variant = 'center',
  closedby = 'any',
  maxWidthClass = 'max-w-lg',
  children,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [contentMounted, setContentMounted] = useState(open);
  const animTokenRef = useRef(0);
  const closingFromEffectRef = useRef(false);

  if (open && !contentMounted) {
    setContentMounted(true);
  }

  const waitAndUnmountContent = useCallback(async (dialog: HTMLDialogElement, token: number) => {
    await waitForDialogAnimations(dialog);
    if (animTokenRef.current !== token) return;
    setContentMounted(false);
  }, []);

  const closeWithTransition = useCallback(async () => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open) return;

    const token = ++animTokenRef.current;

    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      void getComputedStyle(dialog).opacity;
      await waitForDialogAnimations(dialog);
      if (animTokenRef.current !== token) return;
      dialog.removeAttribute('data-closing');
      if (dialog.open) {
        closingFromEffectRef.current = true;
        dialog.close();
        closingFromEffectRef.current = false;
      }
      setContentMounted(false);
      return;
    }

    closingFromEffectRef.current = true;
    dialog.close();
    closingFromEffectRef.current = false;
    await waitAndUnmountContent(dialog, token);
  }, [waitAndUnmountContent]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      animTokenRef.current += 1;
      dialog.removeAttribute('data-closing');
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      void closeWithTransition();
    }
  }, [open, closeWithTransition]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onCloseRef.current();
      if (!closingFromEffectRef.current) {
        const token = ++animTokenRef.current;
        void waitAndUnmountContent(dialog, token);
      }
    };

    const handleCancel = (e: Event) => {
      if (closedby === 'none') {
        e.preventDefault();
        return;
      }
      if (!supportsTopLayerExit()) {
        e.preventDefault();
        void closeWithTransition();
      }
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('cancel', handleCancel);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('cancel', handleCancel);
    };
  }, [closedby, closeWithTransition, waitAndUnmountContent]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open || closedby !== 'any') return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        void closeWithTransition();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [open, closedby, closeWithTransition]);

  const positionClass =
    variant === 'drawer-right'
      ? 'm-0 ml-auto h-[100dvh] w-[90vw] max-w-md border-l border-[var(--border-subtle)] rounded-none'
      : variant === 'drawer-left'
        ? 'm-0 mr-auto h-[100dvh] w-80 max-w-full border-r border-[var(--border-subtle)] rounded-none'
        : `m-auto w-full ${maxWidthClass} max-h-[calc(100dvh-2rem)] rounded-2xl border border-[var(--border-subtle)]`;

  const isDrawer = variant !== 'center';

  return (
    <dialog
      ref={dialogRef}
      {...(hideHeader ? { 'aria-label': title } : { 'aria-labelledby': titleId })}
      {...(isDrawer ? { 'data-drawer': variant } : {})}
      {...({ closedby } as Record<string, unknown>)}
      className={`${positionClass} overflow-hidden bg-[var(--bg-surface)] p-0 text-[var(--text-main)] shadow-2xl`}
    >
      {contentMounted ? (
        <div className={isDrawer ? 'flex h-full flex-col' : 'flex max-h-[calc(100dvh-2rem)] flex-col'}>
          {!hideHeader && (
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-6 py-4">
              <h1
                id={titleId}
                className="font-display text-lg font-semibold text-[var(--text-main)]"
              >
                {title}
              </h1>
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="rounded-lg p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-muted)] hover:text-[var(--text-main)]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          )}
          <div className={isDrawer ? 'flex min-h-0 flex-1 flex-col overflow-y-auto' : 'min-h-0 flex-1 overflow-y-auto'}>
            {children}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
