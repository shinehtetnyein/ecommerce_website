export const API_ENDPOINTS = {
  HEALTH: '/api/v1/health',
  DOCS: '/api/docs',
  AUTH: {
    ME: '/api/v1/auth/me',
    LOGIN: '/api/v1/auth/login',
    REGISTER: '/api/v1/auth/register',
    LOGOUT: '/api/v1/auth/logout',
    LOGOUT_ALL: '/api/v1/auth/logout-all',
    FORGOT_PASSWORD: '/api/v1/auth/forgot-password',
    RESET_PASSWORD: '/api/v1/auth/reset-password',
    VERIFY_EMAIL: '/api/v1/auth/verify-email',
    RESEND_VERIFICATION: '/api/v1/auth/resend-verification',
  },
  ACCOUNT: {
    PROFILE: '/api/v1/account/profile',
    PASSWORD: '/api/v1/account/password',
    ADDRESSES: '/api/v1/account/addresses',
    ADDRESS_BY_ID: (id: number) => `/api/v1/account/addresses/${id}`,
  },
  PRODUCTS: {
    LIST: '/api/v1/products',
    DETAIL: (id: number | string) => `/api/v1/products/${id}`,
    REVIEWS: (id: number | string) => `/api/v1/products/${id}/reviews`,
  },
  CATEGORIES: {
    LIST: '/api/v1/categories',
  },
  BRANDS: {
    LIST: '/api/v1/brands',
  },
  CART: {
    ROOT: '/api/v1/cart',
    ITEM: (id: number) => `/api/v1/cart/${id}`,
  },
  WISHLIST: {
    ROOT: '/api/v1/wishlist',
    TOGGLE: '/api/v1/wishlist/toggle',
  },
  CHECKOUT: {
    PLACE_ORDER: '/api/v1/orders/checkout',
  },
  ORDERS: {
    LIST: '/api/v1/orders',
    TRACK: '/api/v1/orders/track',
    CANCEL: (orderId: string) => `/api/v1/orders/${orderId}/cancel`,
  },
  PAYMENTS: {
    METHODS: '/api/v1/payments/methods',
  },
  SHIPPING: {
    OPTIONS: '/api/v1/shipping/options',
  },
  COUPONS: {
    LIST: '/api/v1/coupons',
    VALIDATE: '/api/v1/coupons/validate',
  },
  CONTACT: {
    SUBMIT: '/api/v1/contact',
  },
  ADMIN: {
    ME: '/api/v1/admin/me',
    LOGIN: '/api/v1/admin/login',
    LOGOUT: '/api/v1/admin/logout',
    DASHBOARD: '/api/v1/admin/dashboard',
    ORDERS: '/api/v1/admin/orders',
    ORDER_STATUS: (orderId: string) => `/api/v1/admin/orders/${orderId}/status`,
    PRODUCTS: '/api/v1/admin/products',
    PRODUCT_VARIANTS: (productId: number) => `/api/v1/admin/products/${productId}/variants`,
    PRODUCT_VARIANT: (productId: number, variantId: number) =>
      `/api/v1/admin/products/${productId}/variants/${variantId}`,
    RESTORE_VARIANT: (productId: number, variantId: number) =>
      `/api/v1/admin/products/${productId}/variants/${variantId}/restore`,
    CUSTOMERS: '/api/v1/admin/customers',
    CUSTOMER: (id: number) => `/api/v1/admin/customers/${id}`,
    RESTORE_CUSTOMER: (id: number) => `/api/v1/admin/customers/${id}/restore`,
    MESSAGES: '/api/v1/admin/messages',
    MESSAGE: (id: number) => `/api/v1/admin/messages/${id}`,
    ACCOUNTS: '/api/v1/admin/accounts',
    ACCOUNT: (id: number) => `/api/v1/admin/accounts/${id}`,
    PROFILE: '/api/v1/admin/profile',
  },
} as const;
