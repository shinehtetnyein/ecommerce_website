import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { normalizePageParams } from '../../shared/utils/helpers.js';
import { inventoryService } from './inventory.service.js';

export const inventoryController = {
  async stats(_req: Request, res: Response): Promise<void> {
    sendSuccess(res, await inventoryService.getStats());
  },

  async list(req: Request, res: Response): Promise<void> {
    const { page, perPage } = normalizePageParams(req.query.page, req.query.limit, 10, 50);
    const result = await inventoryService.listVariants({
      q: req.query.q ? String(req.query.q) : undefined,
      category: req.query.category ? String(req.query.category) : undefined,
      brand: req.query.brand ? String(req.query.brand) : undefined,
      stockStatus: req.query.stockStatus ? String(req.query.stockStatus) : undefined,
      sort: req.query.sort ? String(req.query.sort) : undefined,
      pageParam: page,
      perPage,
    });
    sendSuccess(res, { variants: result.items, pagination: result.pagination });
  },
};
