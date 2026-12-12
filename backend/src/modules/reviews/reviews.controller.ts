import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { asTrimmedString, parseIntParam } from '../../shared/utils/validation.js';
import { reviewsService } from './reviews.service.js';

export const reviewsController = {
  async listForProduct(req: Request, res: Response): Promise<void> {
    const productId = parseIntParam(req.params.productId ?? req.params.id, 'product ID');
    const ratingRaw = req.query.rating;
    const rating =
      ratingRaw !== undefined && String(ratingRaw) !== '' && String(ratingRaw) !== 'all'
        ? Number(ratingRaw)
        : undefined;

    sendSuccess(
      res,
      await reviewsService.listByProduct(productId, {
        rating,
        sort: req.query.sort ? String(req.query.sort) : 'newest',
        page: req.query.page ?? '1',
        limit: req.query.limit ?? '5',
      })
    );
  },

  async createForProduct(req: Request, res: Response): Promise<void> {
    const productId = parseIntParam(req.params.productId ?? req.params.id, 'product ID');
    const actor = req.authUser ?? req.session.user;
    const created = await reviewsService.createReview({
      productId,
      userId: actor?.id ?? null,
      author: asTrimmedString(req.body?.author || actor?.name),
      rating: Number(req.body?.rating),
      title: asTrimmedString(req.body?.title),
      comment: asTrimmedString(req.body?.comment),
    });
    sendSuccess(res, created, 201);
  },
};
