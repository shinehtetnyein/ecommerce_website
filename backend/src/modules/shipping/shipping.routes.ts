import { Router } from 'express';
import { shippingController } from './shipping.controller.js';

export const shippingRoutes = Router();

shippingRoutes.get('/options', shippingController.options);
