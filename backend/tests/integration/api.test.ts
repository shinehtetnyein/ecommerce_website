import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { disconnectDatabase } from '../../src/config/database.js';
import { buildTestApp } from '../helpers/testApp.js';

const app = buildTestApp();

afterAll(async () => {
  await disconnectDatabase();
});

describe('API integration checks', () => {
  it('returns healthy status with Prisma database connection', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.database).toBe('connected');
  });

  it('serves catalog products, categories, brands, shipping, payments, and coupons', async () => {
    const [productsRes, categoriesRes, brandsRes, shippingRes, paymentsRes, couponsRes] =
      await Promise.all([
        request(app).get('/api/v1/products?limit=2'),
        request(app).get('/api/v1/categories'),
        request(app).get('/api/v1/brands'),
        request(app).get('/api/v1/shipping/options?subtotal=1200'),
        request(app).get('/api/v1/payments/methods'),
        request(app).get('/api/v1/coupons'),
      ]);

    expect(productsRes.status).toBe(200);
    expect(productsRes.body.data.items.length).toBeGreaterThan(0);

    expect(categoriesRes.status).toBe(200);
    expect(categoriesRes.body.data.categories.length).toBeGreaterThan(0);

    expect(brandsRes.status).toBe(200);
    expect(brandsRes.body.data.brands.length).toBeGreaterThan(0);

    expect(shippingRes.status).toBe(200);
    expect(shippingRes.body.data.options).toHaveLength(3);

    expect(paymentsRes.status).toBe(200);
    expect(paymentsRes.body.data.methods).toHaveLength(3);

    expect(couponsRes.status).toBe(200);
    expect(couponsRes.body.data.coupons.length).toBeGreaterThan(0);
  });

  it('blocks unauthenticated checkout requests with 401', async () => {
    const res = await request(app).post('/api/v1/orders/checkout').send({});
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
