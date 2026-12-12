import type { ProductReview as PrismaReview } from '@prisma/client';
import { prisma } from '../../config/database.js';
import type { ProductReview, ProductReviewsResponse } from '../../shared/types/index.js';
import { buildPaginationMeta, toIsoString } from '../../shared/utils/helpers.js';

function mapReview(row: PrismaReview): ProductReview {
  return {
    id: row.id,
    product_id: row.productId,
    user_id: row.userId,
    author: row.author,
    rating: row.rating,
    title: row.title,
    comment: row.comment,
    verified: row.verified,
    createdAt: toIsoString(row.createdAt),
  };
}

export const reviewsRepository = {
  async findByProductId(productId: number): Promise<ProductReview[]> {
    const rows = await prisma.productReview.findMany({
      where: { productId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });
    return rows.map(mapReview);
  },

  async findPaged(
    productId: number,
    options: { rating?: number; sort?: string; pageParam?: unknown; perPage?: number }
  ): Promise<ProductReviewsResponse> {
    const where = {
      productId,
      ...(options.rating !== undefined &&
      !Number.isNaN(options.rating) &&
      options.rating >= 1 &&
      options.rating <= 5
        ? { rating: Math.round(options.rating) }
        : {}),
    };

    const orderBy =
      options.sort === 'highest'
        ? [{ rating: 'desc' as const }, { createdAt: 'desc' as const }, { id: 'desc' as const }]
        : options.sort === 'lowest'
          ? [{ rating: 'asc' as const }, { createdAt: 'desc' as const }, { id: 'desc' as const }]
          : [{ createdAt: 'desc' as const }, { id: 'desc' as const }];

    const perPage = options.perPage ?? 5;
    const total = await prisma.productReview.count({ where });
    const pagination = buildPaginationMeta(total, options.pageParam, perPage);
    const skip = (pagination.currentPage - 1) * perPage;

    const rows = await prisma.productReview.findMany({
      where,
      orderBy,
      take: perPage,
      skip,
    });

    return {
      reviews: rows.map(mapReview),
      pagination,
    };
  },

  async addReview(input: {
    productId: number;
    userId: number | null;
    author: string;
    rating: number;
    title: string;
    comment: string;
    verified: boolean;
  }): Promise<{ review: ProductReview; rating: number; reviewCount: number }> {
    return prisma.$transaction(async (tx) => {
      const created = await tx.productReview.create({
        data: {
          productId: input.productId,
          userId: input.userId,
          author: input.author,
          rating: input.rating,
          title: input.title,
          comment: input.comment,
          verified: input.verified,
        },
      });

      const stats = await tx.productReview.aggregate({
        where: { productId: input.productId },
        _count: { _all: true },
        _avg: { rating: true },
      });

      const roundedRating = Number((stats._avg.rating ?? 0).toFixed(1));
      const reviewCount = stats._count._all;

      await tx.product.update({
        where: { id: input.productId },
        data: {
          rating: roundedRating,
          reviewCount,
          updatedAt: new Date(),
        },
      });

      return {
        review: mapReview(created),
        rating: roundedRating,
        reviewCount,
      };
    });
  },
};
