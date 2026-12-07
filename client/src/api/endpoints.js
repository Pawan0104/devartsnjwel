import api, { setToken } from './client.js';
import { buildQuery } from '../utils/format.js';

export const authApi = {
  register: (data) => api.post('/auth/register', data).then((r) => { setToken(r.accessToken); return r; }),
  login: (data) => api.post('/auth/login', data).then((r) => { setToken(r.accessToken); return r; }),
  logout: () => api.post('/auth/logout').finally(() => setToken(null)),
  me: () => api.get('/auth/me'),
  updateMe: (data) => api.patch('/auth/me', data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, email, password) => api.post(`/auth/reset-password/${token}`, { email, password }),
  addresses: {
    list: () => api.get('/auth/addresses'),
    create: (data) => api.post('/auth/addresses', data),
    update: (id, data) => api.patch(`/auth/addresses/${id}`, data),
    remove: (id) => api.delete(`/auth/addresses/${id}`),
  },
};

export const catalogApi = {
  nav: () => api.get('/nav'),
  banners: (placement = 'hero') => api.get(buildQuery('/banners', { placement })),
  categories: () => api.get('/categories/tree'),
  category: (slug) => api.get(`/categories/${slug}`),
  collections: () => api.get('/collections'),
  collection: (slug) => api.get(`/collections/${slug}`),
  gemstones: () => api.get('/gemstones'),
  metals: () => api.get('/metals'),
  purities: () => api.get('/purities'),
  optionSets: () => api.get('/option-sets'),
  products: (params) => api.get(buildQuery('/products', params)),
  product: (slug) => api.get(`/products/${slug}`),
  reviews: (slug) => api.get(`/products/${slug}/reviews`),
  quote: (id, configuration) => api.post(`/products/${id}/quote`, configuration),
  suggest: (q) => api.get(buildQuery('/search/suggest', { q })),
  content: (key) => api.get(`/content/${key}`),
  settings: () => api.get('/settings/public'),
  whatsapp: () => api.get('/whatsapp/config'),
};

export const cartApi = {
  get: () => api.get('/cart'),
  add: (productId, configuration, quantity = 1) => api.post('/cart/items', { productId, configuration, quantity }),
  update: (id, quantity) => api.patch(`/cart/items/${id}`, { quantity }),
  remove: (id) => api.delete(`/cart/items/${id}`),
  applyCoupon: (code) => api.post('/cart/coupon', { code }),
  removeCoupon: () => api.delete('/cart/coupon'),
};

export const userApi = {
  wishlist: () => api.get('/users/me/wishlist'),
  toggleWishlist: (productId) => api.post(`/users/me/wishlist/${productId}`),
  orders: (params) => api.get(buildQuery('/users/me/orders', params)),
  order: (id) => api.get(`/orders/${id}`),
  cancelOrder: (id) => api.post(`/orders/${id}/cancel`),
  returnOrder: (id, data) => api.post(`/orders/${id}/return`, data),
  myReturns: () => api.get('/users/me/returns'),
  myReviews: () => api.get('/users/me/reviews'),
  createReview: (data) => api.post('/reviews', data),
  notifications: () => api.get('/notifications'),
  readNotification: (id) => api.patch(`/notifications/${id}/read`),
};

export const checkoutApi = {
  quote: (data) => api.post('/checkout/quote', data),
  placeOrder: (data, idempotencyKey) => api.post('/orders', data, { headers: { 'Idempotency-Key': idempotencyKey } }),
  razorpayOrder: (orderId) => api.post('/payments/razorpay/create', { orderId }),
  verifyRazorpay: (data) => api.post('/payments/razorpay/verify', data),
  confirmCod: (orderId) => api.post(`/payments/cod/${orderId}`),
};

export const adminApi = {
  dashboard: () => api.get('/admin/dashboard'),
  salesReport: (params) => api.get(buildQuery('/admin/reports/sales', params)),
  list: (resource, params) => api.get(buildQuery(`/admin/${resource}`, params)),
  get: (resource, id) => api.get(`/admin/${resource}/${id}`),
  create: (resource, data) => api.post(`/admin/${resource}`, data),
  update: (resource, id, data) => api.patch(`/admin/${resource}/${id}`, data),
  remove: (resource, id, hard = false) => api.delete(buildQuery(`/admin/${resource}/${id}`, { hard })),
  updateOrder: (id, data) => api.patch(`/admin/orders/${id}`, data),
  decideReturn: (id, data) => api.patch(`/admin/returns/${id}`, data),
  settings: () => api.get('/settings/public'),
  saveSettings: (data) => api.patch('/settings', data),
  upload: (file, folder = 'products') => {
    const form = new FormData();
    form.append('file', file);
    return api.post(buildQuery('/uploads/image', { folder }), form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
};
