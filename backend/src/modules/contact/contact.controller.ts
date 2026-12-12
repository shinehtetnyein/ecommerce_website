import type { Request, Response } from 'express';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { asTrimmedString } from '../../shared/utils/validation.js';
import { contactService } from './contact.service.js';

export const contactController = {
  async submit(req: Request, res: Response): Promise<void> {
    const actor = req.authUser ?? req.session.user;
    await contactService.submitMessage({
      userId: actor?.id ?? null,
      name: asTrimmedString(req.body?.name || actor?.name),
      email: asTrimmedString(req.body?.email || actor?.email),
      subject: asTrimmedString(req.body?.subject) || 'General Inquiry',
      msg: asTrimmedString(req.body?.msg),
    });
    sendSuccess(res, { ok: true, message: 'Message sent successfully.' }, 201);
  },
};
