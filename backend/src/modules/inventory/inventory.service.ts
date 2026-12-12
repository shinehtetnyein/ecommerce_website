import { productsRepository } from '../products/products.repository.js';

export const inventoryService = {
  async getStats() {
    return productsRepository.getInventoryStats();
  },

  async listVariants(options: {
    q?: string;
    category?: string;
    brand?: string;
    stockStatus?: string;
    sort?: string;
    pageParam?: unknown;
    perPage?: number;
  }) {
    return productsRepository.findAdminVariantsPaged(options);
  },

  async checkVariantAvailability(variantId: number, requestedQty: number) {
    const variant = await productsRepository.findVariantById(variantId);
    if (!variant) {
      return { available: false, stockQty: 0 };
    }
    return {
      available: variant.stock_qty >= requestedQty,
      stockQty: variant.stock_qty,
      variant,
    };
  },
};
