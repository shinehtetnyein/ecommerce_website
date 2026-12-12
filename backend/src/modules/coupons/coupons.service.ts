import type { PromoRule } from '../../shared/constants/index.js';
import { couponsRepository } from './coupons.repository.js';

export interface PromoEvaluationResult {
  discountAmount: number;
  appliedPromo: { code: string; label: string } | null;
  promoError: string | null;
}

export const couponsService = {
  async listActiveCoupons(): Promise<PromoRule[]> {
    return couponsRepository.findAllActive();
  },

  async evaluatePromo(codeInput: string | undefined, subtotal: number): Promise<PromoEvaluationResult> {
    const trimmedCode = (codeInput || '').trim().toUpperCase();
    if (!trimmedCode) {
      return { discountAmount: 0, appliedPromo: null, promoError: null };
    }

    const rule = await couponsRepository.findActiveByCode(trimmedCode);
    if (!rule) {
      return {
        discountAmount: 0,
        appliedPromo: null,
        promoError: 'Promo code is invalid or expired.',
      };
    }

    if (subtotal < rule.minSubtotal) {
      return {
        discountAmount: 0,
        appliedPromo: null,
        promoError: `Code ${trimmedCode} requires a subtotal of at least $${rule.minSubtotal}.`,
      };
    }

    const discountAmount =
      rule.type === 'percent'
        ? Math.round((subtotal * rule.value) / 100)
        : Math.min(rule.value, subtotal);

    return {
      discountAmount,
      appliedPromo: { code: rule.code, label: rule.label },
      promoError: null,
    };
  },
};
