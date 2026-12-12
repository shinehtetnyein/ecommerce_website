import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { brandsService } from './brands.service.js';

export const brandsController = {
  async list(_req: Request, res: Response): Promise<void> {
    const brands = await brandsService.listBrands();
    sendSuccess(res, { brands });
  },
};
