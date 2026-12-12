import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { paymentsService } from './payments.service.js';

export const paymentsController = {
  methods(_req: Request, res: Response): void {
    sendSuccess(res, { methods: paymentsService.listPaymentMethods() });
  },
};
