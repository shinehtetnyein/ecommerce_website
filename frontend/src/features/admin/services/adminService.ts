import { API_ENDPOINTS } from '../../../services/api/apiEndpoints';
import { axiosInstance, unwrapEnvelope } from '../../../services/api/axiosInstance';
import type {
  AccountStatus,
  AdminCustomersResponse,
  AdminInventoryResponse,
  AdminMessagesResponse,
  AdminRole,
  AdminUser,
  DashboardData,
  Order,
  OrdersListResponse,
  OrderStatus,
  PaymentStatus,
  UserRole,
} from '../../../types';

export const adminService = {
  async me(): Promise<{ admin: AdminUser | null }> {
    const res = await axiosInstance.get(API_ENDPOINTS.ADMIN.ME);
    return unwrapEnvelope(res.data);
  },

  async login(payload: { email: string; password: string }): Promise<{
    admin: AdminUser;
    token?: string;
  }> {
    const res = await axiosInstance.post(API_ENDPOINTS.ADMIN.LOGIN, payload);
    return unwrapEnvelope(res.data);
  },

  async logout(): Promise<{ ok: boolean }> {
    const res = await axiosInstance.post(API_ENDPOINTS.ADMIN.LOGOUT);
    return unwrapEnvelope(res.data);
  },

  async dashboard(signal?: AbortSignal): Promise<DashboardData> {
    const res = await axiosInstance.get(API_ENDPOINTS.ADMIN.DASHBOARD, { signal });
    return unwrapEnvelope(res.data);
  },

  async listOrders(params: Record<string, unknown>, signal?: AbortSignal): Promise<OrdersListResponse> {
    const res = await axiosInstance.get(API_ENDPOINTS.ADMIN.ORDERS, { params, signal });
    return unwrapEnvelope(res.data);
  },

  async updateOrderStatus(
    orderId: string,
    payload: { order_status?: OrderStatus; paymentStatus?: PaymentStatus }
  ): Promise<{ order: Order }> {
    const res = await axiosInstance.patch(API_ENDPOINTS.ADMIN.ORDER_STATUS(orderId), payload);
    return unwrapEnvelope(res.data);
  },

  async listProducts(
    params: Record<string, unknown>,
    signal?: AbortSignal
  ): Promise<AdminInventoryResponse> {
    const res = await axiosInstance.get(API_ENDPOINTS.ADMIN.PRODUCTS, { params, signal });
    return unwrapEnvelope(res.data);
  },

  async createProduct(formData: FormData): Promise<unknown> {
    const res = await axiosInstance.post(API_ENDPOINTS.ADMIN.PRODUCTS, formData);
    return unwrapEnvelope(res.data);
  },

  async addVariant(
    productId: number,
    payload: { color: string; hex: string; stock_qty: number }
  ): Promise<unknown> {
    const res = await axiosInstance.post(API_ENDPOINTS.ADMIN.PRODUCT_VARIANTS(productId), payload);
    return unwrapEnvelope(res.data);
  },

  async updateVariant(
    productId: number,
    variantId: number,
    payload: Record<string, unknown>
  ): Promise<unknown> {
    const res = await axiosInstance.put(
      API_ENDPOINTS.ADMIN.PRODUCT_VARIANT(productId, variantId),
      payload
    );
    return unwrapEnvelope(res.data);
  },

  async deleteVariant(productId: number, variantId: number): Promise<unknown> {
    const res = await axiosInstance.delete(
      API_ENDPOINTS.ADMIN.PRODUCT_VARIANT(productId, variantId)
    );
    return unwrapEnvelope(res.data);
  },

  async restoreVariant(productId: number, variantId: number): Promise<unknown> {
    const res = await axiosInstance.post(API_ENDPOINTS.ADMIN.RESTORE_VARIANT(productId, variantId));
    return unwrapEnvelope(res.data);
  },

  async listCustomers(
    params: Record<string, unknown>,
    signal?: AbortSignal
  ): Promise<AdminCustomersResponse> {
    const res = await axiosInstance.get(API_ENDPOINTS.ADMIN.CUSTOMERS, { params, signal });
    return unwrapEnvelope(res.data);
  },

  async updateCustomer(
    id: number,
    payload: { status?: AccountStatus; role?: UserRole }
  ): Promise<unknown> {
    const res = await axiosInstance.patch(API_ENDPOINTS.ADMIN.CUSTOMER(id), payload);
    return unwrapEnvelope(res.data);
  },

  async deleteCustomer(id: number): Promise<unknown> {
    const res = await axiosInstance.delete(API_ENDPOINTS.ADMIN.CUSTOMER(id));
    return unwrapEnvelope(res.data);
  },

  async restoreCustomer(id: number): Promise<unknown> {
    const res = await axiosInstance.post(API_ENDPOINTS.ADMIN.RESTORE_CUSTOMER(id));
    return unwrapEnvelope(res.data);
  },

  async listMessages(
    params: Record<string, unknown>,
    signal?: AbortSignal
  ): Promise<AdminMessagesResponse> {
    const res = await axiosInstance.get(API_ENDPOINTS.ADMIN.MESSAGES, { params, signal });
    return unwrapEnvelope(res.data);
  },

  async deleteMessage(id: number): Promise<unknown> {
    const res = await axiosInstance.delete(API_ENDPOINTS.ADMIN.MESSAGE(id));
    return unwrapEnvelope(res.data);
  },

  async listAccounts(signal?: AbortSignal): Promise<{ admins: AdminUser[] }> {
    const res = await axiosInstance.get(API_ENDPOINTS.ADMIN.ACCOUNTS, { signal });
    return unwrapEnvelope(res.data);
  },

  async createAccount(payload: {
    name: string;
    email: string;
    password: string;
    role: AdminRole;
  }): Promise<{ admin: AdminUser }> {
    const res = await axiosInstance.post(API_ENDPOINTS.ADMIN.ACCOUNTS, payload);
    return unwrapEnvelope(res.data);
  },

  async updateAccount(
    id: number,
    payload: { role?: AdminRole; status?: AccountStatus }
  ): Promise<{ admin: AdminUser }> {
    const res = await axiosInstance.patch(API_ENDPOINTS.ADMIN.ACCOUNT(id), payload);
    return unwrapEnvelope(res.data);
  },

  async updateProfile(payload: {
    name: string;
    email: string;
    password?: string;
  }): Promise<{ admin: AdminUser; token?: string }> {
    const res = await axiosInstance.put(API_ENDPOINTS.ADMIN.PROFILE, payload);
    return unwrapEnvelope(res.data);
  },
};
