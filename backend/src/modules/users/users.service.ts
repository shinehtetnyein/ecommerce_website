import bcrypt from 'bcryptjs';
import { JWT_TTL_SECONDS } from '../../config/env.js';
import { AppError } from '../../shared/errors/AppError.js';
import type { SavedAddress, User } from '../../shared/types/index.js';
import { isValidEmail } from '../../shared/utils/helpers.js';
import { signAuthJwt } from '../../shared/utils/jwt.js';
import { usersRepository } from './users.repository.js';

export const usersService = {
  async getProfile(userId: number): Promise<User> {
    const user = await usersRepository.findById(userId);
    if (!user) {
      throw new AppError(404, 'User not found.');
    }
    return user;
  },

  async updateProfile(
    userId: number,
    name: string,
    email: string,
    phone: string
  ): Promise<User> {
    const existing = await usersRepository.findById(userId);
    if (!existing) {
      throw new AppError(404, 'User not found.');
    }
    if (!name || !email) {
      throw new AppError(400, 'Name and email are required.');
    }
    if (!isValidEmail(email)) {
      throw new AppError(400, 'Please enter a valid email address.');
    }
    if (await usersRepository.emailExists(email, userId)) {
      throw new AppError(409, 'Email is already in use.');
    }

    return (await usersRepository.updateProfile(userId, name, email, phone))!;
  },

  async changePassword(
    userId: number,
    currentPassword: string,
    newPassword: string
  ): Promise<{ user: User; token: string; tokenType: 'Bearer'; expiresIn: number; tokenVersion: number }> {
    const user = await usersRepository.findAuthById(userId);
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
    const nextTokenVersion = await usersRepository.updatePassword(
      userId,
      await bcrypt.hash(newPassword, 10)
    );
    const updatedUser = (await usersRepository.findById(userId))!;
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
    if (!(await usersRepository.findById(userId))) {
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
    return usersRepository.createAddress(userId, input);
  },

  async removeAddress(userId: number, addressId: number): Promise<SavedAddress[]> {
    if (!(await usersRepository.findById(userId))) {
      throw new AppError(404, 'User not found.');
    }
    return usersRepository.deleteAddress(userId, addressId);
  },
};
