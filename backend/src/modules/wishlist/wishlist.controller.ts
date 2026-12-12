import type { Request, Response } from 'express';
import { getOwnerContext } from '../../middlewares/authenticate.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { wishlistService } from './wishlist.service.js';

export const wishlistController = {
  async get(req: Request, res: Response): Promise<void> {
    const { ownerKey } = getOwnerContext(req);
    sendSuccess(res, await wishlistService.getWishlist(ownerKey));
  },

  async toggle(req: Request, res: Response): Promise<void> {
    const { ownerKey, userId } = getOwnerContext(req);
    const productId = Number.parseInt(String(req.body?.productId), 10);
    sendSuccess(res, await wishlistService.toggle(ownerKey, userId, productId));
  },
};
