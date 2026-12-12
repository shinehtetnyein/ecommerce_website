import type { PaymentMethodEnum } from '@prisma/client';
import { PAYMENT_STATUS_LABELS } from '../../shared/constants/index.js';
import type { PaymentMethod, PaymentMethodInfo, PaymentStatus } from '../../shared/types/index.js';

export const paymentsService = {
  resolveInitialPaymentStatus(paymentMethod: PaymentMethod): PaymentStatus {
    if (paymentMethod === 'Cash On Delivery') return 'pay_on_delivery';
    if (paymentMethod === 'Bank Transfer') return 'awaiting_transfer';
    return 'pending_verification';
  },

  toPrismaPaymentMethod(paymentMethod: PaymentMethod): PaymentMethodEnum {
    if (paymentMethod === 'Cash On Delivery') return 'CASH_ON_DELIVERY';
    if (paymentMethod === 'Bank Transfer') return 'BANK_TRANSFER';
    return 'CARD_VERIFICATION';
  },

  fromPrismaPaymentMethod(paymentMethod: PaymentMethodEnum): PaymentMethod {
    if (paymentMethod === 'CASH_ON_DELIVERY') return 'Cash On Delivery';
    if (paymentMethod === 'BANK_TRANSFER') return 'Bank Transfer';
    return 'Card Verification';
  },

  listPaymentMethods(): PaymentMethodInfo[] {
    return [
      {
        method: 'Cash On Delivery',
        initialStatus: 'pay_on_delivery',
        label: PAYMENT_STATUS_LABELS.pay_on_delivery,
        description: 'Pay upon insured courier delivery or studio pickup.',
      },
      {
        method: 'Bank Transfer',
        initialStatus: 'awaiting_transfer',
        label: PAYMENT_STATUS_LABELS.awaiting_transfer,
        description: 'Direct wire transfer with order reference verification.',
      },
      {
        method: 'Card Verification',
        initialStatus: 'pending_verification',
        label: PAYMENT_STATUS_LABELS.pending_verification,
        description: 'Manual card authorization verification before dispatch.',
      },
    ];
  },
};
