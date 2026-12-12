import { Router } from 'express';
import { requireUserApi } from '../../middlewares/authenticate.js';
import { asyncHandler } from '../../middlewares/errorHandler.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { usersController } from './users.controller.js';

export const usersRoutes = Router();

usersRoutes.use(requireUserApi);
usersRoutes.get('/profile', asyncHandler(usersController.getProfile));
usersRoutes.put(
  '/profile',
  validateRequest({
    body: {
      name: { required: true, type: 'string', minLength: 2, maxLength: 120, label: 'Name' },
      email: { required: true, type: 'email', label: 'Email' },
      phone: { type: 'string', maxLength: 40, label: 'Phone' },
    },
  }),
  asyncHandler(usersController.updateProfile)
);
usersRoutes.put(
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
  asyncHandler(usersController.changePassword)
);
usersRoutes.post(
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
  asyncHandler(usersController.addAddress)
);
usersRoutes.delete(
  '/addresses/:id',
  validateRequest({
    params: {
      id: { required: true, type: 'integer', min: 1, label: 'Address ID' },
    },
  }),
  asyncHandler(usersController.removeAddress)
);
