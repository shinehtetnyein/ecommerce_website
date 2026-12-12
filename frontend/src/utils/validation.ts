import type React from 'react';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^[+()0-9\s-]{7,20}$/;
export const POSTAL_CODE_REGEX = /^[A-Za-z0-9\s-]{3,12}$/;

export function isValidEmailFormat(value: string): boolean {
  return EMAIL_REGEX.test(value.trim());
}

export function isValidPhoneFormat(value: string): boolean {
  return PHONE_REGEX.test(value.trim());
}

export function isValidPostalCode(value: string): boolean {
  return POSTAL_CODE_REGEX.test(value.trim());
}

export function focusFirstInvalidControl(formEl: HTMLFormElement | null): void {
  if (!formEl) return;
  const first = formEl.querySelector<HTMLElement>('[aria-invalid="true"], :invalid');
  first?.focus();
}

export function isImeComposingEvent(e: React.KeyboardEvent): boolean {
  return e.nativeEvent.isComposing || e.keyCode === 229;
}
