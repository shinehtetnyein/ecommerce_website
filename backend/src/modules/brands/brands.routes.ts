import { Router } from 'express';
import { asyncHandler } from '../../middlewares/errorHandler.js';
import { brandsController } from './brands.controller.js';

export const brandsRoutes = Router();

brandsRoutes.get('/', asyncHandler(brandsController.list));
