import { Router } from 'express';
import { asyncHandler } from '../../middlewares/errorHandler.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { contactController } from './contact.controller.js';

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
