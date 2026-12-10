import { Router } from 'express';
import { accountController } from '../controllers/accountController.js';
import { requireUserApi } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { validateRequest } from '../middleware/validate.js';

export const accountRoutes = Router();

accountRoutes.use(requireUserApi);
accountRoutes.put(
  '/profile',
  validateRequest({
    body: {
      name: { required: true, type: 'string', minLength: 2, maxLength: 120, label: 'Name' },
      email: { required: true, type: 'email', label: 'Email' },
      phone: { type: 'string', maxLength: 40, label: 'Phone' },
    },
  }),
  asyncHandler(accountController.updateProfile)
);
accountRoutes.put(
  '/password',
  validateRequest({
    body: {
      currentPassword: { required: true, type: 'string', minLength: 1, label: 'Current password' },
      newPassword: {
        required: true,
        type: 'string',
        minLength: 6,
        maxLength: 128,
        label: 'New password',
      },
    },
  }),
  asyncHandler(accountController.changePassword)
);
accountRoutes.post(
  '/addresses',
  validateRequest({
    body: {
      label: { required: true, type: 'string', minLength: 1, maxLength: 60, label: 'Label' },
      recipient: { required: true, type: 'string', minLength: 2, maxLength: 120, label: 'Recipient' },
      phone: { required: true, type: 'string', minLength: 4, maxLength: 40, label: 'Phone' },
      address: { required: true, type: 'string', minLength: 3, maxLength: 255, label: 'Address' },
      city: { required: true, type: 'string', minLength: 1, maxLength: 100, label: 'City' },
      region: { required: true, type: 'string', minLength: 1, maxLength: 100, label: 'Region' },
    },
  }),
  asyncHandler(accountController.addAddress)
);
accountRoutes.delete(
  '/addresses/:id',
  validateRequest({
    params: {
      id: { required: true, type: 'integer', min: 1, label: 'Address ID' },
    },
  }),
  asyncHandler(accountController.removeAddress)
);
