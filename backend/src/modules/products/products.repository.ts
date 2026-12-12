import type {
  Prisma,
  Product as PrismaProduct,
  ProductGallery as PrismaGallery,
  ProductVariant as PrismaVariant,
} from '@prisma/client';
import { prisma } from '../../config/database.js';
import { AppError } from '../../shared/errors/AppError.js';
import type {
  AdminVariantRow,
  PaginationMeta,
  PaginationResult,
  Product,
  ProductVariant,
} from '../../shared/types/index.js';
import {
  buildPaginationMeta,
  resolveImageUrl,
  slugify,
  toIsoString,
} from '../../shared/utils/helpers.js';

type PrismaProductWithRelations = PrismaProduct & {
  variants: PrismaVariant[];
  gallery: PrismaGallery[];
};

export interface ProductQueryFilters {
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStock?: boolean;
  collection?: string;
  q?: string;
  sort?: string;
}

function mapVariant(v: PrismaVariant): ProductVariant {
  return {
    id: v.id,
    product_id: v.productId,
    color: v.color,
    hex: v.hex,
    stock_qty: v.stockQty,
    createdAt: toIsoString(v.createdAt),
  };
}

function mapProduct(row: PrismaProductWithRelations): Product {
  const variants = row.variants.map(mapVariant);
  const totalStock = variants.reduce((sum, v) => sum + v.stock_qty, 0);
  const imageUrl = resolveImageUrl(row.imgName);
  const galleryUrls = row.gallery.map((g) => g.imageUrl);
  const originalPrice = row.originalPrice ?? null;
  const discountPercent =
    originalPrice && originalPrice > row.price
      ? Math.round(((originalPrice - row.price) / originalPrice) * 100)
      : 0;

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    category: row.category,
    brand: row.brand,
    price: row.price,
    originalPrice,
    rating: row.rating,
    reviewCount: row.reviewCount,
    salesCount: row.salesCount,
    description: row.description,
    specs: {
      processor: row.specProcessor,
      memory: row.specMemory,
      storage: row.specStorage,
      display: row.specDisplay,
      graphics: row.specGraphics,
      weight: row.specWeight,
    },
    img_name: row.imgName,
    imageUrl,
    gallery: galleryUrls.length > 0 ? galleryUrls : [imageUrl],
    isBestSeller: row.isBestSeller,
    isNewArrival: row.isNewArrival,
    isTrending: row.isTrending,
    isRecommended: row.isRecommended,
    stockqty: totalStock,
    totalStock,
    discountPercent,
    variants,
    createdAt: toIsoString(row.createdAt),
  };
}

const PRODUCT_INCLUDE = {
  variants: {
    where: { deletedAt: null },
    orderBy: { id: 'asc' as const },
  },
  gallery: {
    orderBy: [{ sortOrder: 'asc' as const }, { id: 'asc' as const }],
  },
};

function buildProductWhere(filters: ProductQueryFilters): Prisma.ProductWhereInput {
  const where: Prisma.ProductWhereInput = { deletedAt: null };

  if (filters.category && filters.category !== 'All') {
    where.category = filters.category;
  }
  if (filters.brand && filters.brand !== 'All') {
    where.brand = filters.brand;
  }
  if (
    (filters.minPrice !== undefined && !Number.isNaN(filters.minPrice)) ||
    (filters.maxPrice !== undefined && !Number.isNaN(filters.maxPrice))
  ) {
    where.price = {
      ...(filters.minPrice !== undefined && !Number.isNaN(filters.minPrice)
        ? { gte: filters.minPrice }
        : {}),
      ...(filters.maxPrice !== undefined && !Number.isNaN(filters.maxPrice)
        ? { lte: filters.maxPrice }
        : {}),
    };
  }
  if (filters.minRating !== undefined && !Number.isNaN(filters.minRating)) {
    where.rating = { gte: filters.minRating };
  }
  if (filters.inStock) {
    where.variants = {
      some: { deletedAt: null, stockQty: { gt: 0 } },
    };
  }
  if (filters.collection) {
    const col = filters.collection.toLowerCase();
    if (col === 'bestseller') where.isBestSeller = true;
    else if (col === 'new') where.isNewArrival = true;
    else if (col === 'trending') where.isTrending = true;
    else if (col === 'recommended') where.isRecommended = true;
  }
  if (filters.q && filters.q.trim() !== '') {
    const term = filters.q.trim();
    where.OR = [
      { name: { contains: term } },
      { category: { contains: term } },
      { brand: { contains: term } },
      { description: { contains: term } },
      { specProcessor: { contains: term } },
    ];
  }

  return where;
}

function sortProducts(products: Product[], sort?: string): Product[] {
  const list = [...products];
  switch (sort) {
    case 'price_asc':
      return list.sort((a, b) => a.price - b.price || a.id - b.id);
    case 'price_desc':
      return list.sort((a, b) => b.price - a.price || a.id - b.id);
    case 'rating_desc':
      return list.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount || a.id - b.id);
    case 'discount_desc':
      return list.sort((a, b) => b.discountPercent - a.discountPercent || a.id - b.id);
    case 'newest':
      return list.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.id - a.id
      );
    case 'bestselling':
      return list.sort((a, b) => b.salesCount - a.salesCount || a.id - b.id);
    default:
      return list.sort(
        (a, b) =>
          (Number(b.isBestSeller) * 2 + Number(b.isTrending)) -
            (Number(a.isBestSeller) * 2 + Number(a.isTrending)) || a.id - b.id
      );
  }
}

export const productsRepository = {
  async findAll(filters: ProductQueryFilters = {}): Promise<Product[]> {
    const rows = await prisma.product.findMany({
      where: buildProductWhere(filters),
      include: PRODUCT_INCLUDE,
      orderBy: { id: 'asc' },
    });
    return sortProducts(rows.map(mapProduct), filters.sort);
  },

  async findPaged(
    filters: ProductQueryFilters = {},
    pageParam: unknown = 1,
    perPage = 12
  ): Promise<PaginationResult<Product>> {
    const sorted = await this.findAll(filters);
    const meta = buildPaginationMeta(sorted.length, pageParam, perPage);
    const start = (meta.currentPage - 1) * perPage;
    return {
      items: sorted.slice(start, start + perPage),
      currentPage: meta.currentPage,
      totalPages: meta.totalPages,
      totalItems: meta.totalItems,
      perPage: meta.perPage,
    };
  },

  async getFacets(): Promise<{
    categories: string[];
    brands: string[];
    minPrice: number;
    maxPrice: number;
  }> {
    const rows = await prisma.product.findMany({
      where: { deletedAt: null },
      select: { id: true, category: true, brand: true, price: true },
      orderBy: { id: 'asc' },
    });
    const categories: string[] = [];
    const brands: string[] = [];
    let minPrice = Number.POSITIVE_INFINITY;
    let maxPrice = 0;

    for (const r of rows) {
      if (!categories.includes(r.category)) categories.push(r.category);
      if (!brands.includes(r.brand)) brands.push(r.brand);
      if (r.price < minPrice) minPrice = r.price;
      if (r.price > maxPrice) maxPrice = r.price;
    }

    return {
      categories,
      brands,
      minPrice: rows.length > 0 ? minPrice : 0,
      maxPrice: rows.length > 0 ? maxPrice : 3000,
    };
  },

  async findById(id: number): Promise<Product | null> {
    const row = await prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: PRODUCT_INCLUDE,
    });
    return row ? mapProduct(row) : null;
  },

  async findByIds(ids: number[]): Promise<Product[]> {
    if (ids.length === 0) return [];
    const rows = await prisma.product.findMany({
      where: { id: { in: ids }, deletedAt: null },
      include: PRODUCT_INCLUDE,
      orderBy: { id: 'asc' },
    });
    return rows.map(mapProduct);
  },

  async findRelated(excludeId: number, category: string, limit = 3): Promise<Product[]> {
    const rows = await prisma.product.findMany({
      where: { id: { not: excludeId }, category, deletedAt: null },
      include: PRODUCT_INCLUDE,
      orderBy: { id: 'asc' },
      take: limit,
    });
    return rows.map(mapProduct);
  },

  async findRecommended(excludeId: number, limit = 4): Promise<Product[]> {
    const rows = await prisma.product.findMany({
      where: { id: { not: excludeId }, isRecommended: true, deletedAt: null },
      include: PRODUCT_INCLUDE,
      orderBy: { id: 'asc' },
      take: limit,
    });
    return rows.map(mapProduct);
  },

  async findVariantById(variantId: number): Promise<ProductVariant | null> {
    const v = await prisma.productVariant.findFirst({
      where: { id: variantId, deletedAt: null },
    });
    return v ? mapVariant(v) : null;
  },

  async findVariantByProductAndColor(
    productId: number,
    color: string
  ): Promise<ProductVariant | null> {
    const v = await prisma.productVariant.findFirst({
      where: { productId, color, deletedAt: null },
    });
    return v ? mapVariant(v) : null;
  },

  async findAdminVariants(query = ''): Promise<AdminVariantRow[]> {
    const clean = query.trim();
    const rows = await prisma.productVariant.findMany({
      where: {
        deletedAt: null,
        product: { deletedAt: null },
        ...(clean
          ? {
              OR: [
                { color: { contains: clean } },
                { product: { name: { contains: clean } } },
                { product: { category: { contains: clean } } },
                { product: { brand: { contains: clean } } },
              ],
            }
          : {}),
      },
      include: { product: true },
      orderBy: { id: 'asc' },
    });

    return rows.map((v) => ({
      pd_id: v.id,
      product_id: v.product.id,
      name: v.product.name,
      category: v.product.category,
      brand: v.product.brand,
      price: v.product.price,
      originalPrice: v.product.originalPrice ?? null,
      imageUrl: resolveImageUrl(v.product.imgName),
      color: v.color,
      hex: v.hex,
      stock_qty: v.stockQty,
      deletedAt: v.deletedAt ? toIsoString(v.deletedAt) : null,
    }));
  },

  async findAdminVariantsPaged(options: {
    q?: string;
    category?: string;
    brand?: string;
    stockStatus?: string;
    sort?: string;
    pageParam?: unknown;
    perPage?: number;
  }): Promise<{ items: AdminVariantRow[]; pagination: PaginationMeta }> {
    const where: Prisma.ProductVariantWhereInput = {
      product: {
        deletedAt: null,
        ...(options.category && options.category.toLowerCase() !== 'all'
          ? { category: options.category }
          : {}),
        ...(options.brand && options.brand.toLowerCase() !== 'all'
          ? { brand: options.brand }
          : {}),
      },
      deletedAt: options.stockStatus === 'archived' ? { not: null } : null,
    };

    if (options.stockStatus === 'out') {
      where.stockQty = 0;
    } else if (options.stockStatus === 'low') {
      where.stockQty = { gt: 0, lte: 5 };
    } else if (options.stockStatus === 'in_stock') {
      where.stockQty = { gt: 0 };
    }

    const clean = options.q?.trim();
    if (clean) {
      where.OR = [
        { color: { contains: clean } },
        { product: { name: { contains: clean } } },
        { product: { category: { contains: clean } } },
        { product: { brand: { contains: clean } } },
      ];
    }

    let orderBy: Prisma.ProductVariantOrderByWithRelationInput[] = [{ id: 'asc' }];
    switch (options.sort) {
      case 'stock_asc':
        orderBy = [{ stockQty: 'asc' }, { id: 'asc' }];
        break;
      case 'stock_desc':
        orderBy = [{ stockQty: 'desc' }, { id: 'asc' }];
        break;
      case 'price_asc':
        orderBy = [{ product: { price: 'asc' } }, { id: 'asc' }];
        break;
      case 'price_desc':
        orderBy = [{ product: { price: 'desc' } }, { id: 'asc' }];
        break;
      case 'name_asc':
        orderBy = [{ product: { name: 'asc' } }, { id: 'asc' }];
        break;
    }

    const perPage = options.perPage ?? 10;
    const total = await prisma.productVariant.count({ where });
    const pagination = buildPaginationMeta(total, options.pageParam, perPage);
    const skip = (pagination.currentPage - 1) * perPage;

    const rows = await prisma.productVariant.findMany({
      where,
      include: { product: true },
      orderBy,
      take: perPage,
      skip,
    });

    return {
      items: rows.map((v) => ({
        pd_id: v.id,
        product_id: v.product.id,
        name: v.product.name,
        category: v.product.category,
        brand: v.product.brand,
        price: v.product.price,
        originalPrice: v.product.originalPrice ?? null,
        imageUrl: resolveImageUrl(v.product.imgName),
        color: v.color,
        hex: v.hex,
        stock_qty: v.stockQty,
        deletedAt: v.deletedAt ? toIsoString(v.deletedAt) : null,
      })),
      pagination,
    };
  },

  async createProductWithVariant(input: {
    name: string;
    category: string;
    brand: string;
    price: number;
    originalPrice: number | null;
    description: string;
    specs: Product['specs'];
    imgName: string;
    color: string;
    hex: string;
    stockQty: number;
  }): Promise<{ product: Product; variant: ProductVariant }> {
    return prisma.$transaction(async (tx) => {
      const baseSlug = slugify(input.name);
      const slugTaken = await tx.product.findUnique({
        where: { slug: baseSlug },
        select: { id: true },
      });
      const slug = slugTaken ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

      const created = await tx.product.create({
        data: {
          name: input.name,
          slug,
          category: input.category,
          brand: input.brand,
          price: input.price,
          originalPrice: input.originalPrice,
          rating: 4.8,
          reviewCount: 0,
          salesCount: 0,
          description: input.description,
          specProcessor: input.specs.processor,
          specMemory: input.specs.memory,
          specStorage: input.specs.storage,
          specDisplay: input.specs.display,
          specGraphics: input.specs.graphics,
          specWeight: input.specs.weight,
          imgName: input.imgName,
          isBestSeller: false,
          isNewArrival: true,
          isTrending: true,
          isRecommended: false,
          gallery: {
            create: {
              imageUrl: resolveImageUrl(input.imgName),
              sortOrder: 0,
            },
          },
          variants: {
            create: {
              color: input.color,
              hex: input.hex,
              stockQty: input.stockQty,
            },
          },
        },
        include: PRODUCT_INCLUDE,
      });

      return {
        product: mapProduct(created),
        variant: mapVariant(created.variants[0]!),
      };
    });
  },

  async createVariant(
    productId: number,
    color: string,
    hex: string,
    stockQty: number
  ): Promise<ProductVariant> {
    const existing = await prisma.productVariant.findUnique({
      where: { productId_color: { productId, color } },
    });
    if (existing) {
      if (!existing.deletedAt) {
        throw new AppError(409, `Variant "${color}" already exists for this product.`);
      }
      const restored = await prisma.productVariant.update({
        where: { id: existing.id },
        data: { deletedAt: null, hex, stockQty, updatedAt: new Date() },
      });
      return mapVariant(restored);
    }

    const created = await prisma.productVariant.create({
      data: { productId, color, hex, stockQty },
    });
    return mapVariant(created);
  },

  async updateProductAndVariant(
    productId: number,
    variantId: number,
    patch: {
      name?: string;
      category?: string;
      brand?: string;
      price?: number;
      color?: string;
      hex?: string;
      stock_qty?: number;
    }
  ): Promise<{ product: Product; variant: ProductVariant }> {
    return prisma.$transaction(async (tx) => {
      const productRow = await tx.product.findFirst({
        where: { id: productId, deletedAt: null },
      });
      const variantRow = await tx.productVariant.findFirst({
        where: { id: variantId, productId, deletedAt: null },
      });
      if (!productRow || !variantRow) {
        throw new AppError(404, 'Product variant not found.');
      }

      const nextColor = patch.color ?? variantRow.color;
      if (nextColor !== variantRow.color) {
        const conflict = await tx.productVariant.findFirst({
          where: { productId, color: nextColor, id: { not: variantId } },
          select: { id: true },
        });
        if (conflict) {
          throw new AppError(409, `Variant "${nextColor}" already exists for this product.`);
        }
      }

      await tx.product.update({
        where: { id: productId },
        data: {
          name: patch.name ?? productRow.name,
          category: patch.category ?? productRow.category,
          brand: patch.brand ?? productRow.brand,
          price: patch.price ?? productRow.price,
          updatedAt: new Date(),
        },
      });

      const updatedVariant = await tx.productVariant.update({
        where: { id: variantId },
        data: {
          color: nextColor,
          hex: patch.hex ?? variantRow.hex,
          stockQty: patch.stock_qty ?? variantRow.stockQty,
          updatedAt: new Date(),
        },
      });

      const hydratedProduct = await tx.product.findFirst({
        where: { id: productId, deletedAt: null },
        include: PRODUCT_INCLUDE,
      });

      return {
        product: mapProduct(hydratedProduct!),
        variant: mapVariant(updatedVariant),
      };
    });
  },

  async deleteVariant(productId: number, variantId: number): Promise<boolean> {
    const res = await prisma.productVariant.updateMany({
      where: { id: variantId, productId, deletedAt: null },
      data: { deletedAt: new Date(), updatedAt: new Date() },
    });
    return res.count > 0;
  },

  async restoreVariant(productId: number, variantId: number): Promise<boolean> {
    const res = await prisma.productVariant.updateMany({
      where: { id: variantId, productId, deletedAt: { not: null } },
      data: { deletedAt: null, updatedAt: new Date() },
    });
    return res.count > 0;
  },

  async decrementVariantStock(
    variantId: number,
    qty: number,
    txClient: Prisma.TransactionClient | typeof prisma = prisma
  ): Promise<boolean> {
    const res = await txClient.productVariant.updateMany({
      where: { id: variantId, stockQty: { gte: qty }, deletedAt: null },
      data: { stockQty: { decrement: qty }, updatedAt: new Date() },
    });
    return res.count === 1;
  },

  async restoreVariantStock(
    variantId: number | null,
    productId: number | null,
    color: string,
    qty: number,
    txClient: Prisma.TransactionClient | typeof prisma = prisma
  ): Promise<void> {
    if (variantId !== null) {
      const res = await txClient.productVariant.updateMany({
        where: { id: variantId },
        data: { stockQty: { increment: qty }, updatedAt: new Date() },
      });
      if (res.count > 0) return;
    }
    if (productId !== null) {
      await txClient.productVariant.updateMany({
        where: { productId, color },
        data: { stockQty: { increment: qty }, updatedAt: new Date() },
      });
    }
  },

  async incrementSalesCount(
    productId: number,
    qty: number,
    txClient: Prisma.TransactionClient | typeof prisma = prisma
  ): Promise<void> {
    await txClient.product.update({
      where: { id: productId },
      data: { salesCount: { increment: qty }, updatedAt: new Date() },
    });
  },

  async getInventoryStats(): Promise<{ totalStock: number; productsCount: number }> {
    const [stockAgg, productsCount] = await Promise.all([
      prisma.productVariant.aggregate({
        where: { deletedAt: null },
        _sum: { stockQty: true },
      }),
      prisma.product.count({ where: { deletedAt: null } }),
    ]);
    return {
      totalStock: stockAgg._sum.stockQty ?? 0,
      productsCount,
    };
  },
};
