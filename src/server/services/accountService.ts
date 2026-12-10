import bcrypt from 'bcryptjs';
import type { SavedAddress, User } from '../../shared/types.js';
import { JWT_TTL_SECONDS } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { userRepository } from '../repositories/userRepository.js';
import { isValidEmail } from '../utils/helpers.js';
import { signAuthJwt } from '../utils/jwt.js';

export const accountService = {
  async updateProfile(
    userId: number,
    name: string,
    email: string,
    phone: string
  ): Promise<User> {
    const existing = await userRepository.findById(userId);
    if (!existing) {
      throw new AppError(404, 'User not found.');
    }
    if (!name || !email) {
      throw new AppError(400, 'Name and email are required.');
    }
    if (!isValidEmail(email)) {
      throw new AppError(400, 'Please enter a valid email address.');
    }
    if (await userRepository.emailExists(email, userId)) {
      throw new AppError(409, 'Email is already in use.');
    }

    return (await userRepository.updateProfile(userId, name, email, phone))!;
  },

  async changePassword(
    userId: number,
    currentPassword: string,
    newPassword: string
  ): Promise<{ user: User; token: string; tokenType: 'Bearer'; expiresIn: number; tokenVersion: number }> {
    const user = await userRepository.findAuthById(userId);
    if (!user) {
      throw new AppError(404, 'User not found.');
    }
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
      throw new AppError(400, 'Current password is incorrect.');
    }
    if (newPassword.length < 6) {
      throw new AppError(400, 'New password must be at least 6 characters.');
    }
    if (currentPassword === newPassword) {
      throw new AppError(400, 'New password must be different from your current password.');
    }
    const nextTokenVersion = await userRepository.updatePassword(
      userId,
      await bcrypt.hash(newPassword, 10)
    );
    const updatedUser = (await userRepository.findById(userId))!;
    const token = signAuthJwt({
      sub: updatedUser.id,
      type: 'user',
      email: updatedUser.email,
      role: updatedUser.role,
      tv: nextTokenVersion,
    });
    return {
      user: updatedUser,
      token,
      tokenType: 'Bearer',
      expiresIn: JWT_TTL_SECONDS,
      tokenVersion: nextTokenVersion,
    };
  },

  async addAddress(
    userId: number,
    input: {
      label: string;
      recipient: string;
      phone: string;
      address: string;
      city: string;
      region: string;
      postalCode: string;
      isDefault: boolean;
    }
  ): Promise<SavedAddress[]> {
    if (!(await userRepository.findById(userId))) {
      throw new AppError(404, 'User not found.');
    }
    if (
      !input.label ||
      !input.recipient ||
      !input.phone ||
      !input.address ||
      !input.city ||
      !input.region
    ) {
      throw new AppError(400, 'Please complete all required address fields.');
    }
    return userRepository.createAddress(userId, input);
  },

  async removeAddress(userId: number, addressId: number): Promise<SavedAddress[]> {
    if (!(await userRepository.findById(userId))) {
      throw new AppError(404, 'User not found.');
    }
    return userRepository.deleteAddress(userId, addressId);
  },
};
