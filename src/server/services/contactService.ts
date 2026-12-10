import { AppError } from '../middleware/errorHandler.js';
import { messageRepository } from '../repositories/messageRepository.js';
import { isValidEmail } from '../utils/helpers.js';

export const contactService = {
  async submitMessage(input: {
    userId: number | null;
    name: string;
    email: string;
    subject: string;
    msg: string;
  }): Promise<void> {
    if (!input.name || !input.email || !input.msg) {
      throw new AppError(400, 'Name, email, and message are required.');
    }
    if (!isValidEmail(input.email)) {
      throw new AppError(400, 'Please enter a valid email address.');
    }
    await messageRepository.create({
      userId: input.userId,
      senderName: input.name,
      senderEmail: input.email,
      subject: input.subject || 'General Inquiry',
      msg: input.msg,
    });
  },
};
