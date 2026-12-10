import {
  executeSql,
  queryOne,
  queryRows,
  runInTransaction,
  toMySqlDatetime,
} from '../db/client.js';

export const wishlistRepository = {
  async findProductIds(ownerKey: string): Promise<number[]> {
    const rows = await queryRows<{ product_id: number }>(
      `SELECT w.product_id
       FROM wishlist_items w
       INNER JOIN products p ON p.id = w.product_id AND p.deleted_at IS NULL
       WHERE w.owner_key = ?
       ORDER BY w.id ASC`,
      [ownerKey]
    );
    return rows.map((r) => r.product_id);
  },

  async toggle(ownerKey: string, userId: number | null, productId: number): Promise<boolean> {
    const existing = await queryOne<{ id: number }>(
      'SELECT id FROM wishlist_items WHERE owner_key = ? AND product_id = ?',
      [ownerKey, productId]
    );

    if (existing) {
      await executeSql('DELETE FROM wishlist_items WHERE id = ?', [existing.id]);
      return false;
    }

    await executeSql(
      'INSERT INTO wishlist_items (owner_key, user_id, product_id, created_at) VALUES (?, ?, ?, ?)',
      [ownerKey, userId, productId, toMySqlDatetime()]
    );
    return true;
  },

  async mergeGuestWishlist(guestKey: string, userId: number): Promise<void> {
    const userKey = `user:${userId}`;
    await runInTransaction(async () => {
      const guestItems = await queryRows<{ id: number; product_id: number }>(
        'SELECT id, product_id FROM wishlist_items WHERE owner_key = ?',
        [guestKey]
      );

      for (const item of guestItems) {
        const exists = await queryOne<{ id: number }>(
          'SELECT id FROM wishlist_items WHERE owner_key = ? AND product_id = ?',
          [userKey, item.product_id]
        );
        if (exists) {
          await executeSql('DELETE FROM wishlist_items WHERE id = ?', [item.id]);
        } else {
          await executeSql('UPDATE wishlist_items SET owner_key = ?, user_id = ? WHERE id = ?', [
            userKey,
            userId,
            item.id,
          ]);
        }
      }
    });
  },
};
