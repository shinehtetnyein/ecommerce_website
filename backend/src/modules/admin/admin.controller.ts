import type { Request, Response } from 'express';
import type { AccountStatus, AdminRole, UserRole } from '../../shared/constants/permissions.js';
import type { OrderStatus, PaymentStatus } from '../../shared/types/index.js';
import { sendSuccess } from '../../shared/utils/apiResponse.js';
import { asTrimmedString, parseIntParam } from '../../shared/utils/validation.js';
import { adminService } from './admin.service.js';

export const adminController = {
  me(req: Request, res: Response): void {
    sendSuccess(res, { admin: req.authAdmin || null });
  },

  async login(req: Request, res: Response): Promise<void> {
    const email = asTrimmedString(req.body?.email).toLowerCase();
    const password = String(req.body?.password || '');
    const result = await adminService.login(email, password);
    req.session.admin = {
      ...result.admin,
      tokenVersion: result.tokenVersion,
    };
    sendSuccess(res, {
      admin: result.admin,
      token: result.token,
      tokenType: result.tokenType,
      expiresIn: result.expiresIn,
    });
  },

  logout(req: Request, res: Response): void {
    delete req.session.admin;
    sendSuccess(res, { ok: true });
  },

  async dashboard(_req: Request, res: Response): Promise<void> {
    sendSuccess(res, await adminService.getDashboard());
  },

  async listOrders(req: Request, res: Response): Promise<void> {
    const result = await adminService.listOrdersPaged({
      status: String(req.query.status || 'all'),
      paymentStatus: req.query.paymentStatus ? String(req.query.paymentStatus) : undefined,
      q: req.query.q ? String(req.query.q) : undefined,
      sort: req.query.sort ? String(req.query.sort) : undefined,
      page: req.query.page ?? '1',
      limit: req.query.limit ?? '10',
    });
    sendSuccess(res, result);
  },

  async updateOrderStatus(req: Request, res: Response): Promise<void> {
    const orderId = String(req.params.orderId);
    const order = await adminService.updateOrderStatus(
      orderId,
      req.body?.order_status as OrderStatus | undefined,
      req.body?.paymentStatus as PaymentStatus | undefined
    );
    sendSuccess(res, { order });
  },

  async listProducts(req: Request, res: Response): Promise<void> {
    const result = await adminService.listInventoryPaged({
      q: String(req.query.q || ''),
      category: req.query.category ? String(req.query.category) : undefined,
      brand: req.query.brand ? String(req.query.brand) : undefined,
      stockStatus: req.query.stockStatus ? String(req.query.stockStatus) : undefined,
      sort: req.query.sort ? String(req.query.sort) : undefined,
      page: req.query.page ?? '1',
      limit: req.query.limit ?? '10',
    });
    sendSuccess(res, result);
  },

  async createProduct(req: Request, res: Response): Promise<void> {
    const body = req.body || {};
    const price = Number.parseInt(String(body.price || '0'), 10);
    const originalPrice = body.originalPrice
      ? Number.parseInt(String(body.originalPrice), 10)
      : null;
    const stockQty = Number.parseInt(String(body.stock_qty || '0'), 10);

    const created = await adminService.createProduct({
      name: asTrimmedString(body.name),
      category: asTrimmedString(body.category),
      brand: asTrimmedString(body.brand),
      color: asTrimmedString(body.color),
      hex: asTrimmedString(body.hex) || '#111827',
      price,
      originalPrice,
      stockQty,
      description: asTrimmedString(body.description),
      processor: asTrimmedString(body.processor),
      memory: asTrimmedString(body.memory),
      storage: asTrimmedString(body.storage),
      display: asTrimmedString(body.display),
      graphics: asTrimmedString(body.graphics),
      weight: asTrimmedString(body.weight),
      imgName: req.file ? req.file.filename : 'Alienware.png',
    });

    sendSuccess(res, created, 201);
  },

  async addVariant(req: Request, res: Response): Promise<void> {
    const productId = parseIntParam(req.params.id, 'product ID');
    const color = asTrimmedString(req.body?.color);
    const hex = asTrimmedString(req.body?.hex) || '#111827';
    const stockQty = Number.parseInt(String(req.body?.stock_qty || '0'), 10);

    const variant = await adminService.addVariant(productId, color, hex, stockQty);
    sendSuccess(res, { variant }, 201);
  },

  async updateVariant(req: Request, res: Response): Promise<void> {
    const productId = parseIntParam(req.params.pid, 'product ID');
    const variantId = parseIntParam(req.params.pdId, 'variant ID');
    const body = req.body || {};

    const parsedPrice =
      body.price !== undefined ? Number.parseInt(String(body.price), 10) : undefined;
    const parsedStock =
      body.stock_qty !== undefined ? Number.parseInt(String(body.stock_qty), 10) : undefined;

    const updated = await adminService.updateVariant(productId, variantId, {
      name: body.name ? asTrimmedString(body.name) : undefined,
      category: body.category ? asTrimmedString(body.category) : undefined,
      brand: body.brand ? asTrimmedString(body.brand) : undefined,
      price:
        parsedPrice !== undefined && !Number.isNaN(parsedPrice) && parsedPrice > 0
          ? parsedPrice
          : undefined,
      color: body.color ? asTrimmedString(body.color) : undefined,
      hex: body.hex ? asTrimmedString(body.hex) : undefined,
      stock_qty:
        parsedStock !== undefined && !Number.isNaN(parsedStock) && parsedStock >= 0
          ? parsedStock
          : undefined,
    });

    sendSuccess(res, updated);
  },

  async deleteVariant(req: Request, res: Response): Promise<void> {
    const productId = parseIntParam(req.params.pid, 'product ID');
    const variantId = parseIntParam(req.params.pdId, 'variant ID');
    await adminService.deleteVariant(productId, variantId);
    sendSuccess(res, { ok: true });
  },

  async restoreVariant(req: Request, res: Response): Promise<void> {
    const productId = parseIntParam(req.params.pid, 'product ID');
    const variantId = parseIntParam(req.params.pdId, 'variant ID');
    await adminService.restoreVariant(productId, variantId);
    sendSuccess(res, { ok: true });
  },

  async listCustomers(req: Request, res: Response): Promise<void> {
    const result = await adminService.listCustomersPaged({
      q: req.query.q ? String(req.query.q) : undefined,
      status: req.query.status ? String(req.query.status) : undefined,
      sort: req.query.sort ? String(req.query.sort) : undefined,
      page: req.query.page ?? '1',
      limit: req.query.limit ?? '10',
    });
    sendSuccess(res, result);
  },

  async updateCustomerAccount(req: Request, res: Response): Promise<void> {
    const id = parseIntParam(req.params.id, 'customer ID');
    const status = req.body?.status as AccountStatus | undefined;
    const role = req.body?.role as UserRole | undefined;
    await adminService.updateCustomerAccount(id, { status, role });
    sendSuccess(res, { ok: true });
  },

  async deleteCustomer(req: Request, res: Response): Promise<void> {
    const id = parseIntParam(req.params.id, 'customer ID');
    await adminService.deleteCustomer(id);
    sendSuccess(res, { ok: true });
  },

  async restoreCustomer(req: Request, res: Response): Promise<void> {
    const id = parseIntParam(req.params.id, 'customer ID');
    await adminService.restoreCustomer(id);
    sendSuccess(res, { ok: true });
  },

  async listMessages(req: Request, res: Response): Promise<void> {
    const result = await adminService.listMessagesPaged({
      q: req.query.q ? String(req.query.q) : undefined,
      sort: req.query.sort ? String(req.query.sort) : undefined,
      page: req.query.page ?? '1',
      limit: req.query.limit ?? '10',
    });
    sendSuccess(res, result);
  },

  async deleteMessage(req: Request, res: Response): Promise<void> {
    const id = parseIntParam(req.params.id, 'message ID');
    await adminService.deleteMessage(id);
    sendSuccess(res, { ok: true });
  },

  async listAccounts(_req: Request, res: Response): Promise<void> {
    const admins = await adminService.listAdminAccounts();
    sendSuccess(res, { admins });
  },

  async createAccount(req: Request, res: Response): Promise<void> {
    const role = (req.body?.role ? asTrimmedString(req.body.role) : 'manager') as AdminRole;
    const admin = await adminService.createAdminAccount(
      asTrimmedString(req.body?.name),
      asTrimmedString(req.body?.email),
      String(req.body?.password || ''),
      role
    );
    sendSuccess(res, { admin }, 201);
  },

  async updateAccount(req: Request, res: Response): Promise<void> {
    const targetId = parseIntParam(req.params.id, 'admin ID');
    const admin = await adminService.updateAdminAccount(targetId, req.authAdmin!.id, {
      role: req.body?.role as AdminRole | undefined,
      status: req.body?.status as AccountStatus | undefined,
    });
    sendSuccess(res, { admin });
  },

  async updateProfile(req: Request, res: Response): Promise<void> {
    const result = await adminService.updateAdminProfile(
      req.authAdmin!.id,
      asTrimmedString(req.body?.name),
      asTrimmedString(req.body?.email),
      String(req.body?.password || '') || undefined
    );
    if (req.session.admin) {
      req.session.admin = {
        ...result.admin,
        tokenVersion: result.tokenVersion,
      };
    }
    sendSuccess(res, {
      admin: result.admin,
      token: result.token,
      tokenType: result.tokenType,
      expiresIn: result.expiresIn,
    });
  },
};
