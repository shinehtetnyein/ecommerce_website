import React from 'react';
import { CreditCard, Lock } from 'lucide-react';
import { Button } from '../../../components/common/AppButton';
import { formatPrice } from '../../../utils/format';
import type { PaymentMethod } from '../../../types';

interface PaymentStepProps {
  paymentMethod: PaymentMethod;
  totalAmount: number;
  submitting: boolean;
  onSelectPayment: (method: PaymentMethod) => void;
  onBack: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

const PAYMENT_OPTIONS: Array<{ id: PaymentMethod; title: string; desc: string }> = [
  {
    id: 'Cash On Delivery',
    title: 'Cash On Delivery',
    desc: 'Pay in person upon courier arrival and hardware inspection.',
  },
  {
    id: 'Bank Transfer',
    title: 'Bank Transfer',
    desc: 'Receive invoice reference to settle via direct wire or mobile banking.',
  },
  {
    id: 'Card Verification',
    title: 'Card Verification Request',
    desc: 'Submits your order for manual card authorization verification (no instant simulated charge).',
  },
];

export function PaymentStep({
  paymentMethod,
  totalAmount,
  submitting,
  onSelectPayment,
  onBack,
  onSubmit,
}: PaymentStepProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <h2 className="font-display text-lg font-semibold text-[var(--text-main)]">
        4. Payment Method
      </h2>
      <p className="text-xs text-[var(--text-muted)]">
        Select a supported payment workflow. Orders enter Pending verification until payment
        confirmation is recorded by the backend.
      </p>

      <div className="space-y-3">
        {PAYMENT_OPTIONS.map((opt) => (
          <label
            key={opt.id}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
              paymentMethod === opt.id
                ? 'border-[var(--brand-solid)] bg-[var(--bg-subtle)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
            }`}
          >
            <input
              type="radio"
              name="paymentMethod"
              checked={paymentMethod === opt.id}
              onChange={() => onSelectPayment(opt.id)}
              className="mt-1"
            />
            <div>
              <p className="flex items-center gap-2 text-sm font-semibold text-[var(--text-main)]">
                <CreditCard className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                {opt.title}
              </p>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">{opt.desc}</p>
            </div>
          </label>
        ))}
      </div>

      <div className="flex items-center gap-2 rounded-xl bg-[var(--bg-subtle)] px-4 py-3 text-xs text-[var(--text-muted)]">
        <Lock className="h-4 w-4 text-[var(--text-main)]" aria-hidden="true" />
        Totals and variant availability are verified on the server at submission.
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <Button type="button" variant="outline" onClick={onBack} disabled={submitting}>
          Back
        </Button>
        <Button type="submit" loading={submitting} className="flex-1">
          {submitting ? 'Submitting Order...' : `Place Order (${formatPrice(totalAmount)})`}
        </Button>
      </div>
    </form>
  );
}
