import type { Request, Response } from 'express';
import { productService } from '../services/productService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asTrimmedString, parseIntParam } from '../utils/validation.js';

export const productController = {
  async list(req: Request, res: Response): Promise<void> {
    const {
      category,
      brand,
      minPrice,
      maxPrice,
      minRating,
      inStock,
      collection,
      sort = 'featured',
      q,
      page = '1',
      limit = '12',
    } = req.query;

    const result = await productService.listCatalog(
      {
        category: category ? String(category) : undefined,
        brand: brand ? String(brand) : undefined,
        minPrice: minPrice !== undefined && String(minPrice) !== '' ? Number(minPrice) : undefined,
        maxPrice: maxPrice !== undefined && String(maxPrice) !== '' ? Number(maxPrice) : undefined,
        minRating:
          minRating !== undefined && String(minRating) !== '' ? Number(minRating) : undefined,
        inStock: String(inStock) === 'true',
        collection: collection ? String(collection) : undefined,
        q: q ? String(q) : undefined,
        sort: String(sort),
      },
      page,
      limit
    );
    sendSuccess(res, result);
  },

  async detail(req: Request, res: Response): Promise<void> {
    const id = parseIntParam(req.params.id, 'product ID');
    sendSuccess(res, await productService.getProductDetail(id));
  },

  async listReviews(req: Request, res: Response): Promise<void> {
    const id = parseIntParam(req.params.id, 'product ID');
    const ratingRaw = req.query.rating;
    const rating =
      ratingRaw !== undefined && String(ratingRaw) !== '' && String(ratingRaw) !== 'all'
        ? Number(ratingRaw)
        : undefined;

    sendSuccess(
      res,
      await productService.listReviews(id, {
        rating,
        sort: req.query.sort ? String(req.query.sort) : 'newest',
        page: req.query.page ?? '1',
        limit: req.query.limit ?? '5',
      })
    );
  },

  async createReview(req: Request, res: Response): Promise<void> {
    const productId = parseIntParam(req.params.id, 'product ID');
    const actor = req.authUser ?? req.session.user;
    const author = asTrimmedString(req.body?.author || actor?.name);
    const title = asTrimmedString(req.body?.title);
    const comment = asTrimmedString(req.body?.comment);
    const rating = Number(req.body?.rating);

    const created = await productService.addProductReview({
      productId,
      userId: actor?.id ?? null,
      author,
      rating,
      title,
      comment,
    });
    sendSuccess(res, created, 201);
  },
};
