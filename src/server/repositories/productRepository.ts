import type {
  AdminVariantRow,
  PaginationMeta,
  PaginationResult,
  Product,
  ProductReview,
  ProductReviewsResponse,
  ProductVariant,
} from '../../shared/types.js';
import {
  executeSql,
  queryOne,
  queryRows,
  runInTransaction,
  toIsoString,
  toMySqlDatetime,
} from '../db/client.js';
import { AppError } from '../middleware/errorHandler.js';
import { buildPaginationMeta, resolveImageUrl, slugify } from '../utils/helpers.js';

interface ProductRow {
  id: number;
  name: string;
  slug: string;
  category: string;
  brand: string;
  price: number;
  original_price: number | null;
  rating: number;
  review_count: number;
  sales_count: number;
  description: string;
  spec_processor: string;
  spec_memory: string;
  spec_storage: string;
  spec_display: string;
  spec_graphics: string;
  spec_weight: string;
  img_name: string;
  is_best_seller: number;
  is_new_arrival: number;
  is_trending: number;
  is_recommended: number;
  created_at: Date | string;
}

interface VariantRow {
  id: number;
  product_id: number;
  color: string;
  hex: string;
  stock_qty: number;
  created_at: Date | string;
}

interface GalleryRow {
  product_id: number;
  image_url: string;
}

interface ReviewRow {
  id: number;
  product_id: number;
  user_id: number | null;
  author: string;
  rating: number;
  title: string;
  comment: string;
  verified: number;
  created_at: Date | string;
}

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

async function hydrateProducts(rows: ProductRow[]): Promise<Product[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(', ');

  const [variantRows, galleryRows] = await Promise.all([
    queryRows<VariantRow>(
      `SELECT id, product_id, color, hex, stock_qty, created_at
       FROM product_variants
       WHERE product_id IN (${placeholders}) AND deleted_at IS NULL
       ORDER BY id ASC`,
      ids
    ),
    queryRows<GalleryRow>(
      `SELECT product_id, image_url
       FROM product_gallery
       WHERE product_id IN (${placeholders})
       ORDER BY sort_order ASC, id ASC`,
      ids
    ),
  ]);

  const variantsByProduct = new Map<number, ProductVariant[]>();
  for (const v of variantRows) {
    const list = variantsByProduct.get(v.product_id) ?? [];
    list.push({
      id: v.id,
      product_id: v.product_id,
      color: v.color,
      hex: v.hex,
      stock_qty: Number(v.stock_qty),
      createdAt: toIsoString(v.created_at),
    });
    variantsByProduct.set(v.product_id, list);
  }

  const galleryByProduct = new Map<number, string[]>();
  for (const g of galleryRows) {
    const list = galleryByProduct.get(g.product_id) ?? [];
    list.push(g.image_url);
    galleryByProduct.set(g.product_id, list);
  }

  return rows.map((row) => {
    const variants = variantsByProduct.get(row.id) ?? [];
    const totalStock = variants.reduce((sum, v) => sum + v.stock_qty, 0);
    const imageUrl = resolveImageUrl(row.img_name);
    const gallery = galleryByProduct.get(row.id);
    const price = Number(row.price);
    const originalPrice = row.original_price !== null ? Number(row.original_price) : null;
    const discountPercent =
      originalPrice && originalPrice > price
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : 0;

    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      category: row.category,
      brand: row.brand,
      price,
      originalPrice,
      rating: Number(row.rating),
      reviewCount: Number(row.review_count),
      salesCount: Number(row.sales_count),
      description: row.description,
      specs: {
        processor: row.spec_processor,
        memory: row.spec_memory,
        storage: row.spec_storage,
        display: row.spec_display,
        graphics: row.spec_graphics,
        weight: row.spec_weight,
      },
      img_name: row.img_name,
      imageUrl,
      gallery: gallery && gallery.length > 0 ? gallery : [imageUrl],
      isBestSeller: row.is_best_seller === 1,
      isNewArrival: row.is_new_arrival === 1,
      isTrending: row.is_trending === 1,
      isRecommended: row.is_recommended === 1,
      stockqty: totalStock,
      totalStock,
      discountPercent,
      variants,
      createdAt: toIsoString(row.created_at),
    };
  });
}

function mapReview(row: ReviewRow): ProductReview {
  return {
    id: row.id,
    product_id: row.product_id,
    user_id: row.user_id,
    author: row.author,
    rating: Number(row.rating),
    title: row.title,
    comment: row.comment,
    verified: row.verified === 1,
    createdAt: toIsoString(row.created_at),
  };
}

function buildProductWhereClause(filters: ProductQueryFilters): {
  whereClause: string;
  params: Array<string | number>;
} {
  const conditions: string[] = ['deleted_at IS NULL'];
  const params: Array<string | number> = [];

  if (filters.category && filters.category !== 'All') {
    conditions.push('LOWER(category) = LOWER(?)');
    params.push(filters.category);
  }
  if (filters.brand && filters.brand !== 'All') {
    conditions.push('LOWER(brand) = LOWER(?)');
    params.push(filters.brand);
  }
  if (filters.minPrice !== undefined && !Number.isNaN(filters.minPrice)) {
    conditions.push('price >= ?');
    params.push(filters.minPrice);
  }
  if (filters.maxPrice !== undefined && !Number.isNaN(filters.maxPrice)) {
    conditions.push('price <= ?');
    params.push(filters.maxPrice);
  }
  if (filters.minRating !== undefined && !Number.isNaN(filters.minRating)) {
    conditions.push('rating >= ?');
    params.push(filters.minRating);
  }
  if (filters.inStock) {
    conditions.push(
      'EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = products.id AND pv.deleted_at IS NULL AND pv.stock_qty > 0)'
    );
  }
  if (filters.collection) {
    const col = filters.collection.toLowerCase();
    if (col === 'bestseller') conditions.push('is_best_seller = 1');
    else if (col === 'new') conditions.push('is_new_arrival = 1');
    else if (col === 'trending') conditions.push('is_trending = 1');
    else if (col === 'recommended') conditions.push('is_recommended = 1');
  }
  if (filters.q && filters.q.trim() !== '') {
    const like = `%${filters.q.trim().toLowerCase()}%`;
    conditions.push(
      '(LOWER(name) LIKE ? OR LOWER(category) LIKE ? OR LOWER(brand) LIKE ? OR LOWER(description) LIKE ? OR LOWER(spec_processor) LIKE ?)'
    );
    params.push(like, like, like, like, like);
  }

  return {
    whereClause: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
    params,
  };
}

function resolveProductOrderBy(sort?: string): string {
  switch (sort) {
    case 'price_asc':
      return 'ORDER BY price ASC, id ASC';
    case 'price_desc':
      return 'ORDER BY price DESC, id ASC';
    case 'rating_desc':
      return 'ORDER BY rating DESC, review_count DESC, id ASC';
    case 'discount_desc':
      return 'ORDER BY CASE WHEN original_price IS NOT NULL AND original_price > price THEN ((original_price - price) / original_price) ELSE 0 END DESC, id ASC';
    case 'newest':
      return 'ORDER BY created_at DESC, id DESC';
    case 'bestselling':
      return 'ORDER BY sales_count DESC, id ASC';
    default:
      return 'ORDER BY (is_best_seller * 2 + is_trending) DESC, id ASC';
  }
}

interface AdminVariantDbRow {
  pd_id: number;
  product_id: number;
  name: string;
  category: string;
  brand: string;
  price: number;
  originalPrice: number | null;
  img_name: string;
  color: string;
  hex: string;
  stock_qty: number;
  deleted_at?: Date | string | null;
}

function mapAdminVariant(r: AdminVariantDbRow): AdminVariantRow {
  return {
    pd_id: r.pd_id,
    product_id: r.product_id,
    name: r.name,
    category: r.category,
    brand: r.brand,
    price: Number(r.price),
    originalPrice: r.originalPrice !== null ? Number(r.originalPrice) : null,
    imageUrl: resolveImageUrl(r.img_name),
    color: r.color,
    hex: r.hex,
    stock_qty: Number(r.stock_qty),
    deletedAt: r.deleted_at ? toIsoString(r.deleted_at) : null,
  };
}

export const productRepository = {
  async findAll(filters: ProductQueryFilters = {}): Promise<Product[]> {
    const { whereClause, params } = buildProductWhereClause(filters);
    const orderBy = resolveProductOrderBy(filters.sort);
    const rows = await queryRows<ProductRow>(
      `SELECT * FROM products ${whereClause} ${orderBy}`,
      params
    );
    return hydrateProducts(rows);
  },

  async findPaged(
    filters: ProductQueryFilters = {},
    pageParam: unknown = 1,
    perPage = 12
  ): Promise<PaginationResult<Product>> {
    const { whereClause, params } = buildProductWhereClause(filters);
    const orderBy = resolveProductOrderBy(filters.sort);
    const countRow = await queryOne<{ total: number }>(
      `SELECT COUNT(*) AS total FROM products ${whereClause}`,
      params
    );
    const meta = buildPaginationMeta(Number(countRow?.total ?? 0), pageParam, perPage);
    const offset = (meta.currentPage - 1) * perPage;
    const rows = await queryRows<ProductRow>(
      `SELECT * FROM products ${whereClause} ${orderBy} LIMIT ? OFFSET ?`,
      [...params, perPage, offset]
    );
    const items = await hydrateProducts(rows);
    return {
      items,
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
    const [catRows, brandRows, range] = await Promise.all([
      queryRows<{ category: string }>(
        'SELECT category FROM products WHERE deleted_at IS NULL GROUP BY category ORDER BY MIN(id) ASC'
      ),
      queryRows<{ brand: string }>(
        'SELECT brand FROM products WHERE deleted_at IS NULL GROUP BY brand ORDER BY MIN(id) ASC'
      ),
      queryOne<{ minPrice: number | null; maxPrice: number | null }>(
        'SELECT MIN(price) as minPrice, MAX(price) as maxPrice FROM products WHERE deleted_at IS NULL'
      ),
    ]);

    return {
      categories: catRows.map((r) => r.category),
      brands: brandRows.map((r) => r.brand),
      minPrice: range?.minPrice !== null && range?.minPrice !== undefined ? Number(range.minPrice) : 0,
      maxPrice: range?.maxPrice !== null && range?.maxPrice !== undefined ? Number(range.maxPrice) : 3000,
    };
  },

  async findById(id: number): Promise<Product | null> {
    const row = await queryOne<ProductRow>(
      'SELECT * FROM products WHERE id = ? AND deleted_at IS NULL',
      [id]
    );
    if (!row) return null;
    return (await hydrateProducts([row]))[0] ?? null;
  },

  async findByIds(ids: number[]): Promise<Product[]> {
    if (ids.length === 0) return [];
    const placeholders = ids.map(() => '?').join(', ');
    const rows = await queryRows<ProductRow>(
      `SELECT * FROM products WHERE id IN (${placeholders}) AND deleted_at IS NULL ORDER BY id ASC`,
      ids
    );
    return hydrateProducts(rows);
  },

  async findRelated(excludeId: number, category: string, limit = 3): Promise<Product[]> {
    const rows = await queryRows<ProductRow>(
      'SELECT * FROM products WHERE id != ? AND category = ? AND deleted_at IS NULL ORDER BY id ASC LIMIT ?',
      [excludeId, category, limit]
    );
    return hydrateProducts(rows);
  },

  async findRecommended(excludeId: number, limit = 4): Promise<Product[]> {
    const rows = await queryRows<ProductRow>(
      'SELECT * FROM products WHERE id != ? AND is_recommended = 1 AND deleted_at IS NULL ORDER BY id ASC LIMIT ?',
      [excludeId, limit]
    );
    return hydrateProducts(rows);
  },

  async findReviewsByProductId(productId: number): Promise<ProductReview[]> {
    const rows = await queryRows<ReviewRow>(
      'SELECT * FROM product_reviews WHERE product_id = ? ORDER BY created_at DESC, id DESC',
      [productId]
    );
    return rows.map(mapReview);
  },

  async findReviewsPaged(
    productId: number,
    options: { rating?: number; sort?: string; pageParam?: unknown; perPage?: number }
  ): Promise<ProductReviewsResponse> {
    const conditions = ['product_id = ?'];
    const params: Array<string | number> = [productId];
    if (options.rating !== undefined && !Number.isNaN(options.rating) && options.rating >= 1 && options.rating <= 5) {
      conditions.push('rating = ?');
      params.push(Math.round(options.rating));
    }

    let orderBy = 'ORDER BY created_at DESC, id DESC';
    if (options.sort === 'highest') orderBy = 'ORDER BY rating DESC, created_at DESC, id DESC';
    else if (options.sort === 'lowest') orderBy = 'ORDER BY rating ASC, created_at DESC, id DESC';

    const whereClause = `WHERE ${conditions.join(' AND ')}`;
    const perPage = options.perPage ?? 5;
    const countRow = await queryOne<{ total: number }>(
      `SELECT COUNT(*) AS total FROM product_reviews ${whereClause}`,
      params
    );
    const pagination = buildPaginationMeta(Number(countRow?.total ?? 0), options.pageParam, perPage);
    const offset = (pagination.currentPage - 1) * perPage;
    const rows = await queryRows<ReviewRow>(
      `SELECT * FROM product_reviews ${whereClause} ${orderBy} LIMIT ? OFFSET ?`,
      [...params, perPage, offset]
    );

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
    return runInTransaction(async () => {
      const now = toMySqlDatetime();
      const result = await executeSql(
        `INSERT INTO product_reviews (product_id, user_id, author, rating, title, comment, verified, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          input.productId,
          input.userId,
          input.author,
          input.rating,
          input.title,
          input.comment,
          input.verified ? 1 : 0,
          now,
        ]
      );

      const stats = (await queryOne<{ count: number; avgRating: number }>(
        'SELECT COUNT(*) as count, COALESCE(AVG(rating), 0) as avgRating FROM product_reviews WHERE product_id = ?',
        [input.productId]
      ))!;

      const roundedRating = Number(Number(stats.avgRating).toFixed(1));
      const reviewCount = Number(stats.count);
      await executeSql('UPDATE products SET rating = ?, review_count = ?, updated_at = ? WHERE id = ?', [
        roundedRating,
        reviewCount,
        now,
        input.productId,
      ]);

      const created = (await queryOne<ReviewRow>(
        'SELECT * FROM product_reviews WHERE id = ?',
        [result.insertId]
      ))!;

      return {
        review: mapReview(created),
        rating: roundedRating,
        reviewCount,
      };
    });
  },

  async findVariantById(variantId: number): Promise<ProductVariant | null> {
    const v = await queryOne<VariantRow>(
      'SELECT id, product_id, color, hex, stock_qty, created_at FROM product_variants WHERE id = ? AND deleted_at IS NULL',
      [variantId]
    );
    if (!v) return null;
    return {
      id: v.id,
      product_id: v.product_id,
      color: v.color,
      hex: v.hex,
      stock_qty: Number(v.stock_qty),
      createdAt: toIsoString(v.created_at),
    };
  },

  async findVariantByProductAndColor(
    productId: number,
    color: string
  ): Promise<ProductVariant | null> {
    const v = await queryOne<VariantRow>(
      'SELECT id, product_id, color, hex, stock_qty, created_at FROM product_variants WHERE product_id = ? AND color = ? AND deleted_at IS NULL',
      [productId, color]
    );
    if (!v) return null;
    return {
      id: v.id,
      product_id: v.product_id,
      color: v.color,
      hex: v.hex,
      stock_qty: Number(v.stock_qty),
      createdAt: toIsoString(v.created_at),
    };
  },

  async findAdminVariants(query = ''): Promise<AdminVariantRow[]> {
    const clean = query.trim().toLowerCase();
    const conditions: string[] = ['p.deleted_at IS NULL', 'v.deleted_at IS NULL'];
    const params: string[] = [];
    if (clean) {
      const like = `%${clean}%`;
      conditions.push(
        '(LOWER(p.name) LIKE ? OR LOWER(p.category) LIKE ? OR LOWER(p.brand) LIKE ? OR LOWER(v.color) LIKE ?)'
      );
      params.push(like, like, like, like);
    }
    const where = `WHERE ${conditions.join(' AND ')}`;

    const rows = await queryRows<AdminVariantDbRow>(
      `SELECT
         v.id as pd_id,
         p.id as product_id,
         p.name,
         p.category,
         p.brand,
         p.price,
         p.original_price as originalPrice,
         p.img_name,
         v.color,
         v.hex,
         v.stock_qty,
         v.deleted_at
       FROM product_variants v
       INNER JOIN products p ON p.id = v.product_id
       ${where}
       ORDER BY v.id ASC`,
      params
    );

    return rows.map(mapAdminVariant);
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
    const conditions: string[] = ['p.deleted_at IS NULL'];
    if (options.stockStatus === 'archived') {
      conditions.push('v.deleted_at IS NOT NULL');
    } else {
      conditions.push('v.deleted_at IS NULL');
    }
    const params: Array<string | number> = [];
    const clean = options.q?.trim().toLowerCase();

    if (clean) {
      const like = `%${clean}%`;
      conditions.push(
        '(LOWER(p.name) LIKE ? OR LOWER(p.category) LIKE ? OR LOWER(p.brand) LIKE ? OR LOWER(v.color) LIKE ?)'
      );
      params.push(like, like, like, like);
    }
    if (options.category && options.category.toLowerCase() !== 'all') {
      conditions.push('LOWER(p.category) = LOWER(?)');
      params.push(options.category);
    }
    if (options.brand && options.brand.toLowerCase() !== 'all') {
      conditions.push('LOWER(p.brand) = LOWER(?)');
      params.push(options.brand);
    }
    if (options.stockStatus === 'out') {
      conditions.push('v.stock_qty = 0');
    } else if (options.stockStatus === 'low') {
      conditions.push('v.stock_qty > 0 AND v.stock_qty <= 5');
    } else if (options.stockStatus === 'in_stock') {
      conditions.push('v.stock_qty > 0');
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    let orderBy = 'ORDER BY v.id ASC';
    switch (options.sort) {
      case 'stock_asc':
        orderBy = 'ORDER BY v.stock_qty ASC, v.id ASC';
        break;
      case 'stock_desc':
        orderBy = 'ORDER BY v.stock_qty DESC, v.id ASC';
        break;
      case 'price_asc':
        orderBy = 'ORDER BY p.price ASC, v.id ASC';
        break;
      case 'price_desc':
        orderBy = 'ORDER BY p.price DESC, v.id ASC';
        break;
      case 'name_asc':
        orderBy = 'ORDER BY p.name ASC, v.id ASC';
        break;
    }

    const perPage = options.perPage ?? 10;
    const countRow = await queryOne<{ total: number }>(
      `SELECT COUNT(*) AS total
       FROM product_variants v
       INNER JOIN products p ON p.id = v.product_id
       ${where}`,
      params
    );
    const pagination = buildPaginationMeta(Number(countRow?.total ?? 0), options.pageParam, perPage);
    const offset = (pagination.currentPage - 1) * perPage;

    const rows = await queryRows<AdminVariantDbRow>(
      `SELECT
         v.id as pd_id,
         p.id as product_id,
         p.name,
         p.category,
         p.brand,
         p.price,
         p.original_price as originalPrice,
         p.img_name,
         v.color,
         v.hex,
         v.stock_qty,
         v.deleted_at
       FROM product_variants v
       INNER JOIN products p ON p.id = v.product_id
       ${where}
       ${orderBy}
       LIMIT ? OFFSET ?`,
      [...params, perPage, offset]
    );

    return {
      items: rows.map(mapAdminVariant),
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
    return runInTransaction(async () => {
      const now = toMySqlDatetime();
      const baseSlug = slugify(input.name);
      const slugTaken = await queryOne<{ id: number }>(
        'SELECT id FROM products WHERE slug = ?',
        [baseSlug]
      );
      const slug = slugTaken ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

      const prodRes = await executeSql(
        `INSERT INTO products (
           name, slug, category, brand, price, original_price, rating, review_count, sales_count,
           description, spec_processor, spec_memory, spec_storage, spec_display, spec_graphics, spec_weight,
           img_name, is_best_seller, is_new_arrival, is_trending, is_recommended, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, 4.8, 0, 0, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, 1, 0, ?, ?)`,
        [
          input.name,
          slug,
          input.category,
          input.brand,
          input.price,
          input.originalPrice,
          input.description,
          input.specs.processor,
          input.specs.memory,
          input.specs.storage,
          input.specs.display,
          input.specs.graphics,
          input.specs.weight,
          input.imgName,
          now,
          now,
        ]
      );

      const productId = prodRes.insertId;
      await executeSql(
        'INSERT INTO product_gallery (product_id, image_url, sort_order) VALUES (?, ?, 0)',
        [productId, resolveImageUrl(input.imgName)]
      );

      const varRes = await executeSql(
        'INSERT INTO product_variants (product_id, color, hex, stock_qty, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
        [productId, input.color, input.hex, input.stockQty, now, now]
      );

      const [product, variant] = await Promise.all([
        this.findById(productId),
        this.findVariantById(varRes.insertId),
      ]);
      return { product: product!, variant: variant! };
    });
  },

  async createVariant(
    productId: number,
    color: string,
    hex: string,
    stockQty: number
  ): Promise<ProductVariant> {
    const now = toMySqlDatetime();
    const existing = await queryOne<{ id: number; deleted_at: Date | string | null }>(
      'SELECT id, deleted_at FROM product_variants WHERE product_id = ? AND color = ?',
      [productId, color]
    );
    if (existing) {
      if (!existing.deleted_at) {
        throw new AppError(409, `Variant "${color}" already exists for this product.`);
      }
      await executeSql(
        'UPDATE product_variants SET deleted_at = NULL, hex = ?, stock_qty = ?, updated_at = ? WHERE id = ?',
        [hex, stockQty, now, existing.id]
      );
      return (await this.findVariantById(existing.id))!;
    }
    const result = await executeSql(
      'INSERT INTO product_variants (product_id, color, hex, stock_qty, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [productId, color, hex, stockQty, now, now]
    );
    return (await this.findVariantById(result.insertId))!;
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
    return runInTransaction(async () => {
      const now = toMySqlDatetime();
      const productRow = await queryOne<ProductRow>(
        'SELECT * FROM products WHERE id = ? AND deleted_at IS NULL',
        [productId]
      );
      const variantRow = await queryOne<VariantRow>(
        'SELECT * FROM product_variants WHERE id = ? AND product_id = ? AND deleted_at IS NULL',
        [variantId, productId]
      );

      if (!productRow || !variantRow) {
        throw new AppError(404, 'Product variant not found.');
      }

      await executeSql(
        'UPDATE products SET name = ?, category = ?, brand = ?, price = ?, updated_at = ? WHERE id = ?',
        [
          patch.name ?? productRow.name,
          patch.category ?? productRow.category,
          patch.brand ?? productRow.brand,
          patch.price ?? productRow.price,
          now,
          productId,
        ]
      );

      const nextColor = patch.color ?? variantRow.color;
      if (nextColor !== variantRow.color) {
        const conflict = await queryOne<{ id: number }>(
          'SELECT id FROM product_variants WHERE product_id = ? AND color = ? AND id != ?',
          [productId, nextColor, variantId]
        );
        if (conflict) {
          throw new AppError(409, `Variant "${nextColor}" already exists for this product.`);
        }
      }

      await executeSql(
        'UPDATE product_variants SET color = ?, hex = ?, stock_qty = ?, updated_at = ? WHERE id = ? AND product_id = ?',
        [
          nextColor,
          patch.hex ?? variantRow.hex,
          patch.stock_qty ?? variantRow.stock_qty,
          now,
          variantId,
          productId,
        ]
      );

      const [product, variant] = await Promise.all([
        this.findById(productId),
        this.findVariantById(variantId),
      ]);
      return { product: product!, variant: variant! };
    });
  },

  async deleteVariant(productId: number, variantId: number): Promise<boolean> {
    const now = toMySqlDatetime();
    const result = await executeSql(
      'UPDATE product_variants SET deleted_at = COALESCE(deleted_at, ?), updated_at = ? WHERE id = ? AND product_id = ? AND deleted_at IS NULL',
      [now, now, variantId, productId]
    );
    return result.affectedRows > 0;
  },

  async restoreVariant(productId: number, variantId: number): Promise<boolean> {
    const result = await executeSql(
      'UPDATE product_variants SET deleted_at = NULL, updated_at = ? WHERE id = ? AND product_id = ? AND deleted_at IS NOT NULL',
      [toMySqlDatetime(), variantId, productId]
    );
    return result.affectedRows > 0;
  },

  async decrementVariantStock(variantId: number, qty: number): Promise<boolean> {
    const result = await executeSql(
      'UPDATE product_variants SET stock_qty = stock_qty - ?, updated_at = ? WHERE id = ? AND stock_qty >= ? AND deleted_at IS NULL',
      [qty, toMySqlDatetime(), variantId, qty]
    );
    return result.affectedRows === 1;
  },

  async restoreVariantStock(
    variantId: number | null,
    productId: number | null,
    color: string,
    qty: number
  ): Promise<void> {
    const now = toMySqlDatetime();
    if (variantId !== null) {
      const res = await executeSql(
        'UPDATE product_variants SET stock_qty = stock_qty + ?, updated_at = ? WHERE id = ?',
        [qty, now, variantId]
      );
      if (res.affectedRows > 0) return;
    }
    if (productId !== null) {
      await executeSql(
        'UPDATE product_variants SET stock_qty = stock_qty + ?, updated_at = ? WHERE product_id = ? AND color = ?',
        [qty, now, productId, color]
      );
    }
  },

  async incrementSalesCount(productId: number, qty: number): Promise<void> {
    await executeSql('UPDATE products SET sales_count = sales_count + ?, updated_at = ? WHERE id = ?', [
      qty,
      toMySqlDatetime(),
      productId,
    ]);
  },

  async getInventoryStats(): Promise<{ totalStock: number; productsCount: number }> {
    const [stockRow, prodRow] = await Promise.all([
      queryOne<{ totalStock: number }>(
        'SELECT COALESCE(SUM(stock_qty), 0) as totalStock FROM product_variants WHERE deleted_at IS NULL'
      ),
      queryOne<{ productsCount: number }>(
        'SELECT COUNT(*) as productsCount FROM products WHERE deleted_at IS NULL'
      ),
    ]);
    return {
      totalStock: Number(stockRow?.totalStock ?? 0),
      productsCount: Number(prodRow?.productsCount ?? 0),
    };
  },
};
