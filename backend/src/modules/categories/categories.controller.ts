import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { categoriesService } from './categories.service.js';

export const categoriesController = {
  async list(_req: Request, res: Response): Promise<void> {
    const categories = await categoriesService.listCategories();
    sendSuccess(res, { categories });
  },
};
