import { useId, useState } from 'react';
import { Truck } from 'lucide-react';
import { Button } from '../../../components/common/AppButton';
import type { DeliveryMethod } from '../../../types';

interface DeliveryStepProps {
  deliveryMethod: DeliveryMethod;
  subtotal: number;
  promoCode: string;
  promoError: string | null;
  onSelectDelivery: (method: DeliveryMethod) => Promise<void> | void;
  onPromoChange: (val: string) => void;
  onApplyPromo: () => Promise<void>;
  onBack: () => void;
  onNext: () => void;
}

export function DeliveryStep({
  deliveryMethod,
  subtotal,
  promoCode,
  promoError,
  onSelectDelivery,
  onPromoChange,
  onApplyPromo,
  onBack,
  onNext,
}: DeliveryStepProps) {
  const promoInputId = useId();
  const [applyingPromo, setApplyingPromo] = useState(false);

  const options = [
    {
      id: 'standard' as const,
      title: 'Standard Ground Delivery',
      desc: '3–5 business days · Insured signature delivery',
      cost: subtotal >= 1000 ? 'Free' : '$15',
    },
    {
      id: 'express' as const,
      title: 'Express Air Courier',
      desc: '1–2 business days · Priority studio dispatch',
      cost: '$29',
    },
    {
      id: 'pickup' as const,
      title: 'Flagship Studio Pickup',
      desc: 'Ready within 24 hours · Bring photo ID',
      cost: 'Free',
    },
  ];

  const handleApply = async () => {
    setApplyingPromo(true);
    try {
      await onApplyPromo();
    } finally {
      setApplyingPromo(false);
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="font-display text-lg font-semibold text-[var(--text-main)]">
        3. Delivery Method
      </h2>
      <div className="space-y-3">
        {options.map((opt) => (
          <label
            key={opt.id}
            className={`flex cursor-pointer items-center justify-between rounded-xl border p-4 transition-colors ${
              deliveryMethod === opt.id
                ? 'border-[var(--brand-solid)] bg-[var(--bg-subtle)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
            }`}
          >
            <div className="flex items-start gap-3">
              <input
                type="radio"
                name="deliveryMethod"
                checked={deliveryMethod === opt.id}
                onChange={() => onSelectDelivery(opt.id)}
                className="mt-1"
              />
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-[var(--text-main)]">
                  <Truck className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                  {opt.title}
                </p>
                <p className="text-xs text-[var(--text-muted)]">{opt.desc}</p>
              </div>
            </div>
            <span className="font-mono text-sm font-semibold text-[var(--text-main)]">{opt.cost}</span>
          </label>
        ))}
      </div>

      <div className="pt-2">
        <label
          htmlFor={promoInputId}
          className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]"
        >
          Promo Code (Optional)
        </label>
        <div className="flex gap-2">
          <input
            id={promoInputId}
            type="text"
            value={promoCode}
            onChange={(e) => onPromoChange(e.target.value)}
            placeholder="STUDIO10 or WELCOME50"
            className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs uppercase text-[var(--text-main)]"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={applyingPromo}
            onClick={handleApply}
          >
            Apply
          </Button>
        </div>
        {promoError && (
          <p className="mt-1.5 text-xs font-medium text-[var(--danger-text)]">{promoError}</p>
        )}
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <Button type="button" variant="outline" onClick={onBack}>
          Back
        </Button>
        <Button type="button" onClick={onNext}>
          Continue to Payment
        </Button>
      </div>
    </div>
  );
}
