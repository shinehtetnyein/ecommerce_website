import { prisma } from '../../config/database.js';

export const wishlistRepository = {
  async findProductIds(ownerKey: string): Promise<number[]> {
    const rows = await prisma.wishlistItem.findMany({
      where: {
        ownerKey,
        product: { deletedAt: null },
      },
      select: { productId: true },
      orderBy: { id: 'asc' },
    });
    return rows.map((r) => r.productId);
  },

  async toggle(ownerKey: string, userId: number | null, productId: number): Promise<boolean> {
    const existing = await prisma.wishlistItem.findUnique({
      where: { ownerKey_productId: { ownerKey, productId } },
      select: { id: true },
    });

    if (existing) {
      await prisma.wishlistItem.delete({ where: { id: existing.id } });
      return false;
    }

    await prisma.wishlistItem.create({
      data: { ownerKey, userId, productId },
    });
    return true;
  },

  async mergeGuestWishlist(guestKey: string, userId: number): Promise<void> {
    const userKey = `user:${userId}`;
    await prisma.$transaction(async (tx) => {
      const guestItems = await tx.wishlistItem.findMany({
        where: { ownerKey: guestKey },
      });

      for (const item of guestItems) {
        const exists = await tx.wishlistItem.findUnique({
          where: { ownerKey_productId: { ownerKey: userKey, productId: item.productId } },
          select: { id: true },
        });
        if (exists) {
          await tx.wishlistItem.delete({ where: { id: item.id } });
        } else {
          await tx.wishlistItem.update({
            where: { id: item.id },
            data: { ownerKey: userKey, userId },
          });
        }
      }
    });
  },
};
