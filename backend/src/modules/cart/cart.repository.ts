import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/database.js';
import type { CartItem } from '../../shared/types/index.js';
import { resolveImageUrl } from '../../shared/utils/helpers.js';

export interface RawCartRow {
  id: number;
  owner_key: string;
  user_id: number | null;
  product_id: number;
  variant_id: number;
  qty: number;
}

export const cartRepository = {
  async findItemsByOwner(
    ownerKey: string,
    txClient: Prisma.TransactionClient | typeof prisma = prisma
  ): Promise<CartItem[]> {
    const rows = await txClient.cartItem.findMany({
      where: {
        ownerKey,
        product: { deletedAt: null },
        variant: { deletedAt: null },
      },
      include: {
        product: true,
        variant: true,
      },
      orderBy: { id: 'asc' },
    });

    return rows.map((row) => {
      const unitPrice = row.product.price;
      const qty = row.qty;
      return {
        id: row.id,
        product_id: row.productId,
        variant_id: row.variantId,
        name: row.product.name,
        category: row.product.category,
        brand: row.product.brand,
        imageUrl: resolveImageUrl(row.product.imgName),
        color: row.variant.color,
        hex: row.variant.hex,
        unitPrice,
        originalPrice: row.product.originalPrice ?? null,
        qty,
        maxStock: row.variant.stockQty,
        lineTotal: unitPrice * qty,
      };
    });
  },

  async findItemById(id: number, ownerKey: string): Promise<RawCartRow | null> {
    const row = await prisma.cartItem.findFirst({
      where: { id, ownerKey },
    });
    if (!row) return null;
    return {
      id: row.id,
      owner_key: row.ownerKey,
      user_id: row.userId,
      product_id: row.productId,
      variant_id: row.variantId,
      qty: row.qty,
    };
  },

  async findItemByOwnerAndVariant(
    ownerKey: string,
    variantId: number
  ): Promise<RawCartRow | null> {
    const row = await prisma.cartItem.findUnique({
      where: { ownerKey_variantId: { ownerKey, variantId } },
    });
    if (!row) return null;
    return {
      id: row.id,
      owner_key: row.ownerKey,
      user_id: row.userId,
      product_id: row.productId,
      variant_id: row.variantId,
      qty: row.qty,
    };
  },

  async upsertItem(
    ownerKey: string,
    userId: number | null,
    productId: number,
    variantId: number,
    qty: number
  ): Promise<void> {
    await prisma.cartItem.upsert({
      where: { ownerKey_variantId: { ownerKey, variantId } },
      create: {
        ownerKey,
        userId,
        productId,
        variantId,
        qty,
      },
      update: {
        qty,
        userId,
      },
    });
  },

  async updateItemQty(id: number, ownerKey: string, qty: number): Promise<boolean> {
    const res = await prisma.cartItem.updateMany({
      where: { id, ownerKey },
      data: { qty },
    });
    return res.count > 0;
  },

  async deleteItem(id: number, ownerKey: string): Promise<boolean> {
    const res = await prisma.cartItem.deleteMany({
      where: { id, ownerKey },
    });
    return res.count > 0;
  },

  async clearOwnerCart(
    ownerKey: string,
    txClient: Prisma.TransactionClient | typeof prisma = prisma
  ): Promise<void> {
    await txClient.cartItem.deleteMany({ where: { ownerKey } });
  },

  async mergeGuestCart(guestKey: string, userId: number): Promise<void> {
    const userKey = `user:${userId}`;
    await prisma.$transaction(async (tx) => {
      const guestItems = await tx.cartItem.findMany({
        where: { ownerKey: guestKey },
      });

      for (const item of guestItems) {
        const variant = await tx.productVariant.findFirst({
          where: { id: item.variantId, deletedAt: null },
          select: { stockQty: true },
        });
        const maxStock = variant ? Math.max(1, variant.stockQty) : 10;

        const existing = await tx.cartItem.findUnique({
          where: { ownerKey_variantId: { ownerKey: userKey, variantId: item.variantId } },
        });

        if (existing) {
          const mergedQty = Math.min(existing.qty + item.qty, maxStock);
          await tx.cartItem.update({
            where: { id: existing.id },
            data: { qty: mergedQty },
          });
          await tx.cartItem.delete({ where: { id: item.id } });
        } else {
          await tx.cartItem.update({
            where: { id: item.id },
            data: { ownerKey: userKey, userId },
          });
        }
      }
    });
  },
};
