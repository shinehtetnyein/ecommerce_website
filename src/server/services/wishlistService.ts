import type { WishlistResponse } from '../../shared/types.js';
import { AppError } from '../middleware/errorHandler.js';
import { productRepository } from '../repositories/productRepository.js';
import { wishlistRepository } from '../repositories/wishlistRepository.js';

export const wishlistService = {
  async getWishlist(ownerKey: string): Promise<WishlistResponse> {
    const productIds = await wishlistRepository.findProductIds(ownerKey);
    const products = await productRepository.findByIds(productIds);
    return { productIds, products };
  },

  async toggle(
    ownerKey: string,
    userId: number | null,
    productId: number
  ): Promise<WishlistResponse> {
    const product = await productRepository.findById(productId);
    if (!product) {
      throw new AppError(404, 'Product not found.');
    }

    const wishlisted = await wishlistRepository.toggle(ownerKey, userId, productId);
    const productIds = await wishlistRepository.findProductIds(ownerKey);
    const products = await productRepository.findByIds(productIds);
    return { wishlisted, productIds, products };
  },
};
