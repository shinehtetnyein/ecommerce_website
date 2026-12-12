import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { parseIntParam } from '../../shared/utils/validation.js';
import { productsService } from './products.service.js';

export const productsController = {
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

    const result = await productsService.listCatalog(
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
    sendSuccess(res, await productsService.getProductDetail(id));
  },
};
