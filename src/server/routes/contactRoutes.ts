import { Router } from 'express';
import { contactController } from '../controllers/contactController.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { validateRequest } from '../middleware/validate.js';

export const contactRoutes = Router();

contactRoutes.post(
  '/',
  validateRequest({
    body: {
      msg: { required: true, type: 'string', minLength: 5, maxLength: 4000, label: 'Message' },
    },
  }),
  asyncHandler(contactController.submit)
);
