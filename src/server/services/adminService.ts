import bcrypt from 'bcryptjs';
import { ORDER_STATUS_VALUES, PAYMENT_STATUS_VALUES } from '../../shared/constants.js';
import {
  ADMIN_ROLE_VALUES,
  type AccountStatus,
  type AdminRole,
  type UserRole,
} from '../../shared/permissions.js';
import type {
  AdminCustomersResponse,
  AdminCustomerRow,
  AdminInventoryResponse,
  AdminMessagesResponse,
  AdminUser,
  AdminVariantRow,
  DashboardData,
  Order,
  OrdersListResponse,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductVariant,
  SupportMessageRow,
} from '../../shared/types.js';
import { JWT_TTL_SECONDS } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { adminRepository } from '../repositories/adminRepository.js';
import { messageRepository } from '../repositories/messageRepository.js';
import { orderRepository, toPublicOrder } from '../repositories/orderRepository.js';
import { productRepository } from '../repositories/productRepository.js';
import { userRepository } from '../repositories/userRepository.js';
import { isValidEmail, normalizePageParams } from '../utils/helpers.js';
import { signAuthJwt } from '../utils/jwt.js';

const MAX_ADMIN_LOGIN_ATTEMPTS = 5;
const ADMIN_LOCKOUT_MS = 5 * 60 * 1000;

export const adminService = {
  async login(
    email: string,
    password: string
  ): Promise<{ admin: AdminUser; token: string; tokenType: 'Bearer'; expiresIn: number; tokenVersion: number }> {
    const admin = await adminRepository.findByEmail(email, true);
    if (!admin || admin.deletedAt !== null) {
      throw new AppError(401, 'Invalid admin email or password.', 'INVALID_CREDENTIALS');
    }
    if (admin.status === 'suspended') {
      throw new AppError(403, 'This admin account has been suspended.', 'ACCOUNT_SUSPENDED');
    }
    if (admin.lockedUntil) {
      const remainingMs = new Date(admin.lockedUntil).getTime() - Date.now();
      if (remainingMs > 0) {
        const remainingMinutes = Math.max(1, Math.ceil(remainingMs / 60000));
        throw new AppError(
          423,
          `Admin account temporarily locked. Try again in ${remainingMinutes} minute(s).`,
          'ACCOUNT_LOCKED',
          { lockedUntil: admin.lockedUntil }
        );
      }
    }

    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) {
      const failure = await adminRepository.recordLoginFailure(
        admin.id,
        MAX_ADMIN_LOGIN_ATTEMPTS,
        ADMIN_LOCKOUT_MS
      );
      if (failure.lockedUntil) {
        throw new AppError(
          423,
          'Too many failed admin sign-in attempts. Account locked for 5 minutes.',
          'ACCOUNT_LOCKED',
          { lockedUntil: failure.lockedUntil }
        );
      }
      throw new AppError(401, 'Invalid admin email or password.', 'INVALID_CREDENTIALS');
    }

    await adminRepository.recordLoginSuccess(admin.id);
    const hydrated = (await adminRepository.findById(admin.id))!;
    const state = (await adminRepository.getAuthState(admin.id))!;
    const token = signAuthJwt({
      sub: hydrated.id,
      type: 'admin',
      email: hydrated.email,
      role: hydrated.role,
      tv: state.tokenVersion,
    });

    return {
      admin: hydrated,
      token,
      tokenType: 'Bearer',
      expiresIn: JWT_TTL_SECONDS,
      tokenVersion: state.tokenVersion,
    };
  },

  async getDashboard(): Promise<DashboardData> {
    const [allOrders, inventory, userCount, messageCount] = await Promise.all([
      orderRepository.findAll('all'),
      productRepository.getInventoryStats(),
      userRepository.countAll(),
      messageRepository.countAll(),
    ]);

    const nonCancelled = allOrders.filter((o) => o.order_status !== 'cancelled');
    const totalRevenue = nonCancelled.reduce((sum, o) => sum + o.totalAmount, 0);
    const pendingOrders = allOrders.filter(
      (o) => o.order_status === 'pending' || o.order_status === 'processing'
    ).length;

    const daySeries: Array<{ label: string; revenue: number; orders: number }> = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const day = new Date(today.getTime() - i * 86400000);
      const label = day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const dayOrders = nonCancelled.filter(
        (o) => new Date(o.createdAt).toDateString() === day.toDateString()
      );
      daySeries.push({
        label,
        revenue: dayOrders.reduce((sum, o) => sum + o.totalAmount, 0),
        orders: dayOrders.length,
      });
    }

    return {
      kpis: {
        users: userCount,
        pendingOrders,
        totalOrders: allOrders.length,
        totalRevenue,
        messages: messageCount,
        totalStock: inventory.totalStock,
        productsCount: inventory.productsCount,
      },
      daySeries,
      recentOrders: allOrders.slice(0, 6).map(toPublicOrder),
    };
  },

  async listOrders(statusFilter = 'all'): Promise<Order[]> {
    const orders = await orderRepository.findAll(statusFilter);
    return orders.map(toPublicOrder);
  },

  async listOrdersPaged(options: {
    status?: string;
    paymentStatus?: string;
    q?: string;
    sort?: string;
    page?: unknown;
    limit?: unknown;
  }): Promise<OrdersListResponse> {
    const { page, perPage } = normalizePageParams(options.page, options.limit, 10, 50);
    const result = await orderRepository.findPaged({
      status: options.status,
      paymentStatus: options.paymentStatus,
      q: options.q,
      sort: options.sort,
      pageParam: page,
      perPage,
    });
    return {
      orders: result.items.map(toPublicOrder),
      pagination: result.pagination,
    };
  },

  async updateOrderStatus(
    orderCode: string,
    orderStatus?: OrderStatus,
    paymentStatus?: PaymentStatus
  ): Promise<Order> {
    const validOrderStatus =
      orderStatus && ORDER_STATUS_VALUES.includes(orderStatus) ? orderStatus : undefined;
    const validPaymentStatus =
      paymentStatus && PAYMENT_STATUS_VALUES.includes(paymentStatus)
        ? paymentStatus
        : undefined;

    const updated = await orderRepository.updateStatus(
      orderCode,
      validOrderStatus,
      validPaymentStatus
    );
    if (!updated) {
      throw new AppError(404, 'Order not found.');
    }
    return toPublicOrder(updated);
  },

  async listInventory(query = ''): Promise<{ variants: AdminVariantRow[]; products: Product[] }> {
    const [variants, products] = await Promise.all([
      productRepository.findAdminVariants(query),
      productRepository.findAll(),
    ]);
    return { variants, products };
  },

  async listInventoryPaged(options: {
    q?: string;
    category?: string;
    brand?: string;
    stockStatus?: string;
    sort?: string;
    page?: unknown;
    limit?: unknown;
  }): Promise<AdminInventoryResponse> {
    const { page, perPage } = normalizePageParams(options.page, options.limit, 10, 50);
    const [pagedVariants, products, facets] = await Promise.all([
      productRepository.findAdminVariantsPaged({
        q: options.q,
        category: options.category,
        brand: options.brand,
        stockStatus: options.stockStatus,
        sort: options.sort,
        pageParam: page,
        perPage,
      }),
      productRepository.findAll(),
      productRepository.getFacets(),
    ]);
    return {
      variants: pagedVariants.items,
      products,
      pagination: pagedVariants.pagination,
      facets: {
        categories: facets.categories,
        brands: facets.brands,
      },
    };
  },

  async createProduct(input: {
    name: string;
    category: string;
    brand: string;
    color: string;
    hex: string;
    price: number;
    originalPrice: number | null;
    stockQty: number;
    description: string;
    processor: string;
    memory: string;
    storage: string;
    display: string;
    graphics: string;
    weight: string;
    imgName: string;
  }): Promise<{ product: Product; variant: ProductVariant }> {
    if (
      !input.name ||
      !input.category ||
      !input.brand ||
      !input.color ||
      Number.isNaN(input.price) ||
      input.price <= 0
    ) {
      throw new AppError(400, 'Name, category, brand, color, and valid price are required.');
    }

    return productRepository.createProductWithVariant({
      name: input.name,
      category: input.category,
      brand: input.brand,
      price: input.price,
      originalPrice:
        input.originalPrice && input.originalPrice > input.price ? input.originalPrice : null,
      description:
        input.description ||
        `${input.brand} ${input.name} engineered for high-reliability performance and precision design.`,
      specs: {
        processor: input.processor || 'Intel Core Ultra 7',
        memory: input.memory || '16GB DDR5',
        storage: input.storage || '1TB NVMe SSD',
        display: input.display || '14.5" QHD+ Anti-Glare',
        graphics: input.graphics || 'Integrated / Discrete GPU',
        weight: input.weight || '1.75 kg',
      },
      imgName: input.imgName || 'Alienware.png',
      color: input.color,
      hex: input.hex || '#111827',
      stockQty: Math.max(0, input.stockQty || 0),
    });
  },

  async addVariant(
    productId: number,
    color: string,
    hex: string,
    stockQty: number
  ): Promise<ProductVariant> {
    if (!(await productRepository.findById(productId))) {
      throw new AppError(404, 'Product not found.');
    }
    if (!color || Number.isNaN(stockQty) || stockQty < 0) {
      throw new AppError(400, 'Color and non-negative quantity are required.');
    }
    return productRepository.createVariant(productId, color, hex || '#111827', stockQty);
  },

  async updateVariant(
    productId: number,
    variantId: number,
    patch: {
      name?: string;
      category?: string;
      brand?: string;
      price?: number;
      color?: string;
      hex?: string;
      stock_qty?: number;
    }
  ): Promise<{ product: Product; variant: ProductVariant }> {
    return productRepository.updateProductAndVariant(productId, variantId, patch);
  },

  async deleteVariant(productId: number, variantId: number): Promise<void> {
    const deleted = await productRepository.deleteVariant(productId, variantId);
    if (!deleted) {
      throw new AppError(404, 'Variant not found.');
    }
  },

  async restoreVariant(productId: number, variantId: number): Promise<void> {
    const restored = await productRepository.restoreVariant(productId, variantId);
    if (!restored) {
      throw new AppError(404, 'Archived variant not found.');
    }
  },

  async listCustomers(): Promise<AdminCustomerRow[]> {
    return userRepository.listCustomersWithStats();
  },

  async listCustomersPaged(options: {
    q?: string;
    status?: string;
    sort?: string;
    page?: unknown;
    limit?: unknown;
  }): Promise<AdminCustomersResponse> {
    const { page, perPage } = normalizePageParams(options.page, options.limit, 10, 50);
    const result = await userRepository.listCustomersWithStatsPaged({
      q: options.q,
      status: options.status,
      sort: options.sort,
      pageParam: page,
      perPage,
    });
    return {
      customers: result.items,
      pagination: result.pagination,
    };
  },

  async updateCustomerAccount(
    id: number,
    patch: { status?: AccountStatus; role?: UserRole }
  ): Promise<void> {
    const updated = await userRepository.updateStatusAndRole(id, patch);
    if (!updated) {
      throw new AppError(404, 'Customer not found.');
    }
  },

  async deleteCustomer(id: number): Promise<void> {
    if (!(await userRepository.deleteById(id))) {
      throw new AppError(404, 'Customer not found.');
    }
  },

  async restoreCustomer(id: number): Promise<void> {
    if (!(await userRepository.restoreById(id))) {
      throw new AppError(404, 'Archived customer not found.');
    }
  },

  async listMessages(): Promise<SupportMessageRow[]> {
    return messageRepository.findAll();
  },

  async listMessagesPaged(options: {
    q?: string;
    sort?: string;
    page?: unknown;
    limit?: unknown;
  }): Promise<AdminMessagesResponse> {
    const { page, perPage } = normalizePageParams(options.page, options.limit, 10, 50);
    const result = await messageRepository.findAllPaged({
      q: options.q,
      sort: options.sort,
      pageParam: page,
      perPage,
    });
    return {
      messages: result.items,
      pagination: result.pagination,
    };
  },

  async deleteMessage(id: number): Promise<void> {
    if (!(await messageRepository.deleteById(id))) {
      throw new AppError(404, 'Message not found.');
    }
  },

  async listAdminAccounts(): Promise<AdminUser[]> {
    return adminRepository.listAll();
  },

  async createAdminAccount(
    name: string,
    email: string,
    password: string,
    role: AdminRole = 'manager'
  ): Promise<AdminUser> {
    if (!name || !email || !password) {
      throw new AppError(400, 'Name, email, and password are required.');
    }
    if (!isValidEmail(email)) {
      throw new AppError(400, 'Please enter a valid email address.');
    }
    if (password.length < 6) {
      throw new AppError(400, 'Password must be at least 6 characters.');
    }
    if (!ADMIN_ROLE_VALUES.includes(role)) {
      throw new AppError(400, 'Invalid admin role.');
    }
    if (await adminRepository.emailExists(email)) {
      throw new AppError(409, 'Admin email already exists.');
    }
    return adminRepository.create(name, email, await bcrypt.hash(password, 10), role);
  },

  async updateAdminAccount(
    targetId: number,
    actorId: number,
    patch: { role?: AdminRole; status?: AccountStatus }
  ): Promise<AdminUser> {
    if (targetId === actorId && patch.status === 'suspended') {
      throw new AppError(400, 'You cannot suspend your own signed-in admin account.');
    }
    if (targetId === actorId && patch.role) {
      throw new AppError(400, 'You cannot change your own role.');
    }
    if (patch.role && !ADMIN_ROLE_VALUES.includes(patch.role)) {
      throw new AppError(400, 'Invalid admin role.');
    }
    if (patch.status && patch.status !== 'active' && patch.status !== 'suspended') {
      throw new AppError(400, 'Invalid account status.');
    }
    const updated = await adminRepository.updateRoleOrStatus(targetId, patch);
    if (!updated) {
      throw new AppError(404, 'Admin account not found.');
    }
    return updated;
  },

  async updateAdminProfile(
    id: number,
    name: string,
    email: string,
    password?: string
  ): Promise<{ admin: AdminUser; token: string; tokenType: 'Bearer'; expiresIn: number; tokenVersion: number }> {
    const target = await adminRepository.findById(id);
    if (!target) {
      throw new AppError(404, 'Admin not found.');
    }
    const nextName = name || target.name;
    const nextEmail = email || target.email;
    if (!isValidEmail(nextEmail)) {
      throw new AppError(400, 'Please enter a valid email address.');
    }
    if (password !== undefined && password.length > 0 && password.length < 6) {
      throw new AppError(400, 'Password must be at least 6 characters.');
    }
    if (await adminRepository.emailExists(nextEmail, id)) {
      throw new AppError(409, 'Admin email already exists.');
    }
    const nextHash = password ? await bcrypt.hash(password, 10) : undefined;
    const updated = (await adminRepository.update(id, nextName, nextEmail, nextHash))!;
    const state = (await adminRepository.getAuthState(id))!;
    const token = signAuthJwt({
      sub: updated.id,
      type: 'admin',
      email: updated.email,
      role: updated.role,
      tv: state.tokenVersion,
    });
    return {
      admin: updated,
      token,
      tokenType: 'Bearer',
      expiresIn: JWT_TTL_SECONDS,
      tokenVersion: state.tokenVersion,
    };
  },
};
