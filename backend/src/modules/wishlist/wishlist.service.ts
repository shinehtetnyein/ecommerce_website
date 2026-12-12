import { AppError } from '../../shared/errors/AppError.js';
import type { WishlistResponse } from '../../shared/types/index.js';
import { productsRepository } from '../products/products.repository.js';
import { wishlistRepository } from './wishlist.repository.js';

export const wishlistService = {
  async getWishlist(ownerKey: string): Promise<WishlistResponse> {
    const productIds = await wishlistRepository.findProductIds(ownerKey);
    const products = await productsRepository.findByIds(productIds);
    return { productIds, products };
  },

  async toggle(
    ownerKey: string,
    userId: number | null,
    productId: number
  ): Promise<WishlistResponse> {
    const product = await productsRepository.findById(productId);
    if (!product) {
      throw new AppError(404, 'Product not found.');
    }

    const wishlisted = await wishlistRepository.toggle(ownerKey, userId, productId);
    const productIds = await wishlistRepository.findProductIds(ownerKey);
    const products = await productsRepository.findByIds(productIds);
    return { wishlisted, productIds, products };
  },
};
