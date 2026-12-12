import { prisma } from '../../config/database.js';
import type { PromoRule } from '../../shared/constants/index.js';

export const couponsRepository = {
  async findActiveByCode(code: string): Promise<PromoRule | null> {
    const row = await prisma.promoCode.findFirst({
      where: { code: code.trim().toUpperCase(), active: true },
    });
    if (!row) return null;
    return {
      code: row.code,
      type: row.type,
      value: row.value,
      minSubtotal: row.minSubtotal,
      label: row.label,
    };
  },

  async findAllActive(): Promise<PromoRule[]> {
    const rows = await prisma.promoCode.findMany({
      where: { active: true },
      orderBy: { code: 'asc' },
    });
    return rows.map((row) => ({
      code: row.code,
      type: row.type,
      value: row.value,
      minSubtotal: row.minSubtotal,
      label: row.label,
    }));
  },
};
