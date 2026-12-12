import { prisma } from '../../config/database.js';
import type { CategorySummary } from '../../shared/types/index.js';
import { slugify } from '../../shared/utils/helpers.js';

export const categoriesService = {
  async listCategories(): Promise<CategorySummary[]> {
    const grouped = await prisma.product.groupBy({
      by: ['category'],
      where: { deletedAt: null },
      _count: { _all: true },
      _min: { price: true, id: true },
      _max: { price: true },
    });

    return grouped
      .sort((a, b) => (a._min.id ?? 0) - (b._min.id ?? 0))
      .map((entry) => ({
        name: entry.category,
        slug: slugify(entry.category),
        productCount: entry._count._all,
        minPrice: entry._min.price ?? 0,
        maxPrice: entry._max.price ?? 0,
      }));
  },
};
