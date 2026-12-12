import { Router } from 'express';
import { requireAdminApi } from '../../middlewares/authenticate.js';
import { requirePermission } from '../../middlewares/authorize.js';
import { asyncHandler } from '../../middlewares/errorHandler.js';
import { inventoryController } from './inventory.controller.js';

export const inventoryRoutes = Router();

inventoryRoutes.use(requireAdminApi);
inventoryRoutes.get('/stats', requirePermission('products:read'), asyncHandler(inventoryController.stats));
inventoryRoutes.get('/', requirePermission('products:read'), asyncHandler(inventoryController.list));
