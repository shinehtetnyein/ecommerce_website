import { Router } from 'express';
import { requireUserApi } from '../../middlewares/authenticate.js';
import { asyncHandler } from '../../middlewares/errorHandler.js';
import {
  authAttemptRateLimiter,
  sensitiveActionRateLimiter,
} from '../../middlewares/rateLimiter.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import { authController } from './auth.controller.js';

export const authRoutes = Router();

authRoutes.get('/me', asyncHandler(authController.me));
authRoutes.post(
  '/login',
  authAttemptRateLimiter,
  validateRequest({
    body: {
      email: { required: true, type: 'email', label: 'Email' },
      password: { required: true, type: 'string', minLength: 1, label: 'Password' },
    },
  }),
  asyncHandler(authController.login)
);
authRoutes.post(
  '/register',
  authAttemptRateLimiter,
  validateRequest({
    body: {
      name: { required: true, type: 'string', minLength: 2, maxLength: 120, label: 'Name' },
      email: { required: true, type: 'email', label: 'Email' },
      password: { required: true, type: 'string', minLength: 6, maxLength: 128, label: 'Password' },
      password_confirmation: {
        required: true,
        type: 'string',
        matchField: 'password',
        label: 'Password confirmation',
      },
    },
  }),
  asyncHandler(authController.register)
);
authRoutes.post('/logout', asyncHandler(authController.logout));
authRoutes.post('/logout-all', requireUserApi, asyncHandler(authController.logoutAll));
authRoutes.post(
  '/forgot-password',
  sensitiveActionRateLimiter,
  validateRequest({
    body: {
      email: { required: true, type: 'email', label: 'Email' },
    },
  }),
  asyncHandler(authController.forgotPassword)
);
authRoutes.post(
  '/reset-password',
  sensitiveActionRateLimiter,
  validateRequest({
    body: {
      token: { required: true, type: 'string', minLength: 16, label: 'Reset token' },
      password: { required: true, type: 'string', minLength: 6, maxLength: 128, label: 'Password' },
    },
  }),
  asyncHandler(authController.resetPassword)
);
authRoutes.post('/verify-email', sensitiveActionRateLimiter, asyncHandler(authController.verifyEmail));
authRoutes.get('/verify-email', sensitiveActionRateLimiter, asyncHandler(authController.verifyEmail));
authRoutes.post(
  '/resend-verification',
  requireUserApi,
  sensitiveActionRateLimiter,
  asyncHandler(authController.resendVerification)
);
