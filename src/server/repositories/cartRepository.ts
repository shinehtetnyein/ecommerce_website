import type { PromoRule } from '../../shared/constants.js';
import type { CartItem } from '../../shared/types.js';
import {
  executeSql,
  queryOne,
  queryRows,
  runInTransaction,
  toMySqlDatetime,
} from '../db/client.js';
import { resolveImageUrl } from '../utils/helpers.js';

interface JoinedCartRow {
  id: number;
  product_id: number;
  variant_id: number;
  qty: number;
  name: string;
  category: string;
  brand: string;
  img_name: string;
  unit_price: number;
  original_price: number | null;
  color: string;
  hex: string;
  max_stock: number;
}

interface RawCartRow {
  id: number;
  owner_key: string;
  user_id: number | null;
  product_id: number;
  variant_id: number;
  qty: number;
}

interface PromoRow {
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  min_subtotal: number;
  label: string;
}

export const cartRepository = {
  async findItemsByOwner(ownerKey: string): Promise<CartItem[]> {
    const rows = await queryRows<JoinedCartRow>(
      `SELECT
         c.id,
         c.product_id,
         c.variant_id,
         c.qty,
         p.name,
         p.category,
         p.brand,
         p.img_name,
         p.price as unit_price,
         p.original_price,
         v.color,
         v.hex,
         v.stock_qty as max_stock
       FROM cart_items c
       INNER JOIN products p ON p.id = c.product_id AND p.deleted_at IS NULL
       INNER JOIN product_variants v ON v.id = c.variant_id AND v.deleted_at IS NULL
       WHERE c.owner_key = ?
       ORDER BY c.id ASC`,
      [ownerKey]
    );

    return rows.map((row) => {
      const unitPrice = Number(row.unit_price);
      const qty = Number(row.qty);
      return {
        id: row.id,
        product_id: row.product_id,
        variant_id: row.variant_id,
        name: row.name,
        category: row.category,
        brand: row.brand,
        imageUrl: resolveImageUrl(row.img_name),
        color: row.color,
        hex: row.hex,
        unitPrice,
        originalPrice: row.original_price !== null ? Number(row.original_price) : null,
        qty,
        maxStock: Number(row.max_stock),
        lineTotal: unitPrice * qty,
      };
    });
  },

  async findItemById(id: number, ownerKey: string): Promise<RawCartRow | null> {
    return queryOne<RawCartRow>('SELECT * FROM cart_items WHERE id = ? AND owner_key = ?', [
      id,
      ownerKey,
    ]);
  },

  async findItemByOwnerAndVariant(
    ownerKey: string,
    variantId: number
  ): Promise<RawCartRow | null> {
    return queryOne<RawCartRow>(
      'SELECT * FROM cart_items WHERE owner_key = ? AND variant_id = ?',
      [ownerKey, variantId]
    );
  },

  async upsertItem(
    ownerKey: string,
    userId: number | null,
    productId: number,
    variantId: number,
    qty: number
  ): Promise<void> {
    await executeSql(
      `INSERT INTO cart_items (owner_key, user_id, product_id, variant_id, qty, created_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE qty = ?, user_id = ?`,
      [ownerKey, userId, productId, variantId, qty, toMySqlDatetime(), qty, userId]
    );
  },

  async updateItemQty(id: number, ownerKey: string, qty: number): Promise<boolean> {
    const res = await executeSql(
      'UPDATE cart_items SET qty = ? WHERE id = ? AND owner_key = ?',
      [qty, id, ownerKey]
    );
    return res.affectedRows > 0;
  },

  async deleteItem(id: number, ownerKey: string): Promise<boolean> {
    const res = await executeSql('DELETE FROM cart_items WHERE id = ? AND owner_key = ?', [
      id,
      ownerKey,
    ]);
    return res.affectedRows > 0;
  },

  async clearOwnerCart(ownerKey: string): Promise<void> {
    await executeSql('DELETE FROM cart_items WHERE owner_key = ?', [ownerKey]);
  },

  async mergeGuestCart(guestKey: string, userId: number): Promise<void> {
    const userKey = `user:${userId}`;
    await runInTransaction(async () => {
      const guestItems = await queryRows<RawCartRow>(
        'SELECT * FROM cart_items WHERE owner_key = ?',
        [guestKey]
      );

      for (const item of guestItems) {
        const variant = await queryOne<{ stock_qty: number }>(
          'SELECT stock_qty FROM product_variants WHERE id = ? AND deleted_at IS NULL',
          [item.variant_id]
        );
        const maxStock = variant ? Math.max(1, Number(variant.stock_qty)) : 10;

        const existing = await queryOne<{ id: number; qty: number }>(
          'SELECT id, qty FROM cart_items WHERE owner_key = ? AND variant_id = ?',
          [userKey, item.variant_id]
        );

        if (existing) {
          const mergedQty = Math.min(Number(existing.qty) + Number(item.qty), maxStock);
          await executeSql('UPDATE cart_items SET qty = ? WHERE id = ?', [mergedQty, existing.id]);
          await executeSql('DELETE FROM cart_items WHERE id = ?', [item.id]);
        } else {
          await executeSql('UPDATE cart_items SET owner_key = ?, user_id = ? WHERE id = ?', [
            userKey,
            userId,
            item.id,
          ]);
        }
      }
    });
  },

  async findPromoByCode(code: string): Promise<PromoRule | null> {
    const row = await queryOne<PromoRow>(
      'SELECT code, type, value, min_subtotal, label FROM promo_codes WHERE UPPER(code) = UPPER(?) AND active = 1',
      [code]
    );
    if (!row) return null;
    return {
      code: row.code,
      type: row.type,
      value: Number(row.value),
      minSubtotal: Number(row.min_subtotal),
      label: row.label,
    };
  },
};
