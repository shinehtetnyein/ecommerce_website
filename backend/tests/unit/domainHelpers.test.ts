import { describe, expect, it } from 'vitest';
import { paymentsService } from '../../src/modules/payments/payments.service.js';
import { shippingService } from '../../src/modules/shipping/shipping.service.js';
import { getPermissionsForRole, hasPermission } from '../../src/shared/constants/permissions.js';
import { buildPaginationMeta, resolveImageUrl, slugify } from '../../src/shared/utils/helpers.js';

describe('Domain services and helpers', () => {
  it('calculates shipping costs across thresholds and methods', () => {
    expect(shippingService.calculateShippingCost('standard', 500, true)).toBe(15);
    expect(shippingService.calculateShippingCost('standard', 1200, true)).toBe(0);
    expect(shippingService.calculateShippingCost('express', 1500, true)).toBe(29);
    expect(shippingService.calculateShippingCost('pickup', 500, true)).toBe(0);
    expect(shippingService.calculateShippingCost('express', 0, false)).toBe(0);
  });

  it('maps payment methods cleanly to Prisma enums and initial statuses', () => {
    expect(paymentsService.resolveInitialPaymentStatus('Cash On Delivery')).toBe('pay_on_delivery');
    expect(paymentsService.resolveInitialPaymentStatus('Bank Transfer')).toBe('awaiting_transfer');
    expect(paymentsService.resolveInitialPaymentStatus('Card Verification')).toBe('pending_verification');

    const prismaEnum = paymentsService.toPrismaPaymentMethod('Bank Transfer');
    expect(prismaEnum).toBe('BANK_TRANSFER');
    expect(paymentsService.fromPrismaPaymentMethod(prismaEnum)).toBe('Bank Transfer');
  });

  it('resolves RBAC permissions and utility helpers', () => {
    const clerkPerms = getPermissionsForRole('inventory_clerk');
    expect(hasPermission(clerkPerms, 'products:write')).toBe(true);
    expect(hasPermission(clerkPerms, 'admins:manage')).toBe(false);

    expect(slugify('Alienware X14 R2')).toBe('alienware-x14-r2');
    expect(resolveImageUrl('Alienware.png')).toBe('/images/img/dell/Alienware.png');
    expect(resolveImageUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');

    const pageMeta = buildPaginationMeta(25, 2, 10);
    expect(pageMeta).toEqual({
      currentPage: 2,
      totalPages: 3,
      totalItems: 25,
      perPage: 10,
      hasMore: true,
    });
  });
});
