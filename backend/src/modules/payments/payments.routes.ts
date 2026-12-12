import { Router } from 'express';
import { paymentsController } from './payments.controller.js';

export const paymentsRoutes = Router();

paymentsRoutes.get('/methods', paymentsController.methods);
