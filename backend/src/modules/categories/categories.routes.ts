import { Router } from 'express';
import { asyncHandler } from '../../middlewares/errorHandler.js';
import { categoriesController } from './categories.controller.js';

export const categoriesRoutes = Router();

categoriesRoutes.get('/', asyncHandler(categoriesController.list));
