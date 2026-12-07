import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import {
  Product, Category, Collection, Gemstone, Metal, Purity, OptionSet, Inventory,
  Banner, Coupon, Review, ReturnRequest, Refund, Notification, ContentBlock,
  Order, Payment, User, AdminUser, AuditLog,
} from '../models/index.js';
import { ok, created } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound } from '../utils/AppError.js';
import { audit } from '../middleware/audit.js';
import { clearSettingsCache } from '../services/settings.service.js';

export const RESOURCES = {
  products: { model: Product, permission: 'product', search: ['title', 'sku'] },
  categories: { model: Category, permission: 'category', search: ['name', 'slug'] },
  collections: { model: Collection, permission: 'collection', search: ['name', 'slug'] },
  gemstones: { model: Gemstone, permission: 'gemstone', search: ['name', 'slug'] },
  metals: { model: Metal, permission: 'metal', search: ['name', 'slug'] },
  purities: { model: Purity, permission: 'purity', search: ['name', 'slug'] },
  'option-sets': { model: OptionSet, permission: 'customization', search: ['key', 'label'] },
  inventories: { model: Inventory, permission: 'inventory', search: ['warehouse'] },
  banners: { model: Banner, permission: 'banner', search: ['title', 'subtitle'] },
  coupons: { model: Coupon, permission: 'coupon', search: ['code'] },
  reviews: { model: Review, permission: 'review', search: ['title', 'body'] },
  returns: { model: ReturnRequest, permission: 'return', search: ['reason'] },
  refunds: { model: Refund, permission: 'refund', search: ['providerRefundId'] },
  notifications: { model: Notification, permission: 'notification', search: ['title'] },
  content: { model: ContentBlock, permission: 'content', search: ['key', 'title'] },
  orders: { model: Order, permission: 'order', search: ['orderNumber', 'guestEmail'] },
  payments: { model: Payment, permission: 'payment', search: ['providerOrderId', 'providerPaymentId'] },
  users: { model: User, permission: 'user', search: ['name', 'email'] },
  admins: { model: AdminUser, permission: 'admin', search: [] },
  'audit-logs': { model: AuditLog, permission: 'audit', search: ['action', 'entity'] },
};

const resourceConfig = (name) => {
  const config = RESOURCES[name];
  if (!config) throw notFound('Unknown admin resource');
  return config;
};

export const listResource = asyncHandler(async (req, res) => {
  const { model, search } = resourceConfig(req.params.resource);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const filter = {};
  if (req.query.q && search.length) filter.$or = search.map((field) => ({ [field]: { $regex: req.query.q, $options: 'i' } }));
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
  if (req.query.status) filter.status = req.query.status;
  const sortField = String(req.query.sort || 'createdAt').replace(/[^a-zA-Z.]/g, '');
  const direction = req.query.order === 'asc' ? 1 : -1;
  const select = req.params.resource === 'users' ? '-passwordHash -refreshTokenHash -resetTokenHash' : undefined;
  const [items, total] = await Promise.all([
    model.find(filter).select(select).sort({ [sortField]: direction }).skip((page - 1) * limit).limit(limit).lean(),
    model.countDocuments(filter),
  ]);
  ok(res, items, { page, limit, total, totalPages: Math.ceil(total / limit) });
});

export const getResource = asyncHandler(async (req, res) => {
  const { model } = resourceConfig(req.params.resource);
  const item = await model.findById(req.params.id).lean();
  if (!item) throw notFound('Record not found');
  ok(res, item);
});

export const createResource = asyncHandler(async (req, res) => {
  const { model } = resourceConfig(req.params.resource);
  let payload = { ...req.body };
  if (req.params.resource === 'users') {
    payload.passwordHash = await bcrypt.hash(payload.password || crypto.randomBytes(12).toString('hex'), 12);
    delete payload.password;
  }
  if (req.params.resource === 'admins') {
    const user = await User.findById(payload.userId);
    if (!user) throw notFound('User not found');
    user.role = payload.role || 'staff';
    await user.save();
  }
  const item = await model.create(payload);
  await audit(req, 'create', req.params.resource, String(item._id), undefined, item);
  clearSettingsCache();
  created(res, item);
});

export const updateResource = asyncHandler(async (req, res) => {
  const { model } = resourceConfig(req.params.resource);
  const item = await model.findById(req.params.id);
  if (!item) throw notFound('Record not found');
  const before = JSON.parse(JSON.stringify(item.toObject()));
  Object.assign(item, req.body);
  await item.save();
  await audit(req, 'update', req.params.resource, String(item._id), before, item);
  clearSettingsCache();
  ok(res, item);
});

export const deleteResource = asyncHandler(async (req, res) => {
  const { model } = resourceConfig(req.params.resource);
  const item = await model.findById(req.params.id);
  if (!item) throw notFound('Record not found');
  const before = JSON.parse(JSON.stringify(item.toObject()));
  if (req.query.hard === 'true' && ['categories', 'banners', 'coupons', 'content'].includes(req.params.resource)) {
    await model.deleteOne({ _id: item._id });
  } else if ('isActive' in item) {
    item.isActive = false;
    await item.save();
  } else {
    await model.deleteOne({ _id: item._id });
  }
  await audit(req, 'delete', req.params.resource, String(item._id), before, undefined);
  clearSettingsCache();
  ok(res, { deleted: true });
});

export const dashboard = asyncHandler(async (_req, res) => {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [revenue, ordersCount, customers, productsCount, lowStock, recentOrders, recentReviews] = await Promise.all([
    Order.aggregate([{ $match: { paymentStatus: 'paid', createdAt: { $gte: monthStart } } }, { $group: { _id: null, total: { $sum: '$pricing.totalMinor' }, count: { $sum: 1 } } }]),
    Order.countDocuments({}),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments({ isActive: true }),
    Inventory.find({ $expr: { $lte: ['$quantity', '$lowStockThreshold'] }, isActive: true }).populate('variantId', 'sku').limit(10).lean(),
    Order.find({}).sort({ createdAt: -1 }).limit(8).lean(),
    Review.find({ status: 'pending' }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);
  ok(res, {
    stats: {
      revenueMinorThisMonth: revenue[0]?.total || 0,
      paidOrdersThisMonth: revenue[0]?.count || 0,
      totalOrders: ordersCount,
      customers,
      activeProducts: productsCount,
      lowStockCount: lowStock.length,
    },
    lowStock, recentOrders, recentReviews,
  });
});

export const salesReport = asyncHandler(async (req, res) => {
  const from = req.query.from ? new Date(req.query.from) : new Date(Date.now() - 30 * 86400000);
  const to = req.query.to ? new Date(req.query.to) : new Date();
  const group = req.query.group === 'month' ? { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } } : { day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } } };
  const rows = await Order.aggregate([
    { $match: { createdAt: { $gte: from, $lte: to }, paymentStatus: 'paid' } },
    { $group: { _id: group, revenueMinor: { $sum: '$pricing.totalMinor' }, orders: { $sum: 1 } } },
    { $sort: { '_id.day': 1, '_id.month': 1 } },
  ]);
  ok(res, rows);
});

export const updateOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw notFound('Order not found');
  const before = JSON.parse(JSON.stringify(order.toObject()));
  if (req.body.status) {
    order.status = req.body.status;
    order.timeline.push({ status: req.body.status, note: req.body.note || `Status updated by admin` });
  }
  if (req.body.tracking) order.tracking = { ...order.tracking, ...req.body.tracking };
  await order.save();
  await audit(req, 'update', 'orders', String(order._id), before, order);
  ok(res, order);
});

export const decideReturn = asyncHandler(async (req, res) => {
  const request = await ReturnRequest.findById(req.params.id);
  if (!request) throw notFound('Return request not found');
  request.status = req.body.status;
  request.decidedBy = req.user._id;
  request.decidedAt = new Date();
  await request.save();
  if (request.status === 'approved') {
    const order = await Order.findById(request.orderId);
    const item = order.items[request.itemIndex || 0];
    const refund = await Refund.create({
      returnId: request._id, orderId: order._id,
      amountMinor: item ? item.lineTotalMinor : order.pricing.totalMinor,
      notes: req.body.notes,
    });
    request.refundId = refund._id;
    await request.save();
    await Order.updateOne({ _id: order._id }, { status: 'returned', paymentStatus: 'refunded' });
  }
  await audit(req, 'decision', 'returns', String(request._id), undefined, request);
  ok(res, request);
});
