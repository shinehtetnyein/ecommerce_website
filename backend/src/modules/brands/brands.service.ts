import { prisma } from '../../config/database.js';
import type { BrandSummary } from '../../shared/types/index.js';
import { slugify } from '../../shared/utils/helpers.js';

export const brandsService = {
  async listBrands(): Promise<BrandSummary[]> {
    const grouped = await prisma.product.groupBy({
      by: ['brand'],
      where: { deletedAt: null },
      _count: { _all: true },
      _min: { id: true },
    });

    return grouped
      .sort((a, b) => (a._min.id ?? 0) - (b._min.id ?? 0))
      .map((entry) => ({
        name: entry.brand,
        slug: slugify(entry.brand),
        productCount: entry._count._all,
      }));
  },
};
