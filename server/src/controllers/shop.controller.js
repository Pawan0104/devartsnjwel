import { Wishlist, Product, Review, Order, ReturnRequest, Notification } from '../models/index.js';
import { ok, created } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError, notFound, forbidden } from '../utils/AppError.js';
import { getOrCreateCart, hydrateCart, addItemToCart, validateCoupon } from '../services/cart.service.js';
import { createOrderFromCart, cancelOrder } from '../services/order.service.js';
import { createRazorpayOrder, verifyPayment } from '../services/payment.service.js';
import { sendOrderConfirmation, sendPaymentReceipt } from '../services/mail.service.js';

export const getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req, res);
  ok(res, await hydrateCart(cart));
});

export const addToCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req, res);
  await addItemToCart(cart, req.body);
  ok(res, await hydrateCart(cart));
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req, res);
  const item = cart.items.id(req.params.id);
  if (!item) throw notFound('Cart item not found');
  item.quantity = Math.min(20, Math.max(1, Number(req.body.quantity) || 1));
  await cart.save();
  ok(res, await hydrateCart(cart));
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req, res);
  cart.items.pull(req.params.id);
  await cart.save();
  ok(res, await hydrateCart(cart));
});

export const applyCoupon = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req, res);
  const hydrated = await hydrateCart(cart);
  await validateCoupon(req.body.code, hydrated.pricing.subtotalMinor, req.user?._id);
  cart.couponCode = String(req.body.code).toUpperCase();
  await cart.save();
  ok(res, await hydrateCart(cart));
});

export const removeCoupon = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req, res);
  cart.couponCode = undefined;
  await cart.save();
  ok(res, await hydrateCart(cart));
});

export const getWishlist = asyncHandler(async (req, res) => {
  let wishlist = await Wishlist.findOne({ userId: req.user._id }).populate('items.productId').lean();
  if (!wishlist) wishlist = { items: [] };
  ok(res, wishlist.items.filter((i) => i.productId));
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  let wishlist = await Wishlist.findOne({ userId: req.user._id });
  if (!wishlist) wishlist = await Wishlist.create({ userId: req.user._id, items: [] });
  const existing = wishlist.items.find((i) => String(i.productId) === req.params.productId);
  if (existing) wishlist.items.pull(existing._id);
  else {
    if (!await Product.exists({ _id: req.params.productId, isActive: true })) throw notFound('Product not found');
    wishlist.items.push({ productId: req.params.productId });
  }
  await wishlist.save();
  ok(res, { added: !existing, count: wishlist.items.length });
});

export const checkoutQuote = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req, res);
  const hydrated = await hydrateCart(cart);
  if (req.body.couponCode && !cart.couponCode) {
    await validateCoupon(req.body.couponCode, hydrated.pricing.subtotalMinor, req.user?._id);
  }
  ok(res, hydrated);
});

export const createOrder = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req, res);
  const hydrated = await hydrateCart(cart);
  const key = req.headers['idempotency-key'];
  const order = await createOrderFromCart({
    cart, hydrated, body: req.body, user: req.user, idempotencyKey: key,
  });
  const email = req.user?.email || req.body.email;
  if (email) await sendOrderConfirmation(email, order);
  created(res, order);
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).lean();
  if (!order) throw notFound('Order not found');
  const isOwner = req.user && String(order.userId) === String(req.user._id);
  const isAdmin = ['admin', 'superadmin', 'staff'].includes(req.user?.role);
  if (!isOwner && !isAdmin && order.guestEmail !== req.body?.email) {
    // Guest lookup is allowed via query email so confirmation pages work without login.
    if (req.query.email !== order.guestEmail) throw forbidden('You cannot view this order');
  }
  ok(res, order);
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 10;
  const [orders, total] = await Promise.all([
    Order.find({ userId: req.user._id }).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Order.countDocuments({ userId: req.user._id }),
  ]);
  ok(res, orders, { page, limit, total, totalPages: Math.ceil(total / limit) });
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw notFound('Order not found');
  if (!req.user || String(order.userId) !== String(req.user._id)) throw forbidden('You cannot cancel this order');
  ok(res, await cancelOrder(order));
});

export const createRazorpay = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw notFound('Order not found');
  if (!req.user || String(order.userId) !== String(req.user._id)) throw forbidden('You cannot pay for this order');
  ok(res, await createRazorpayOrder(order));
});

export const verifyRazorpay = asyncHandler(async (req, res) => {
  const order = await verifyPayment(req.body);
  const email = req.user?.email || order.guestEmail;
  if (email) await sendPaymentReceipt(email, order);
  ok(res, order);
});

export const confirmCod = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw notFound('Order not found');
  if (order.paymentMethod !== 'cod') throw new AppError(400, 'VALIDATION_ERROR', 'Order is not a cash-on-delivery order');
  if (order.paymentStatus === 'paid') return ok(res, order);
  order.paymentStatus = 'paid';
  order.timeline.push({ status: 'confirmed', note: 'Cash on delivery confirmed' });
  await order.save();
  ok(res, order);
});

export const createReview = asyncHandler(async (req, res) => {
  const { productId, rating, title, body, orderId } = req.body;
  if (!await Product.exists({ _id: productId, isActive: true })) throw notFound('Product not found');
  const verifiedPurchase = orderId && await Order.exists({ _id: orderId, userId: req.user._id, paymentStatus: 'paid' });
  const review = await Review.create({ productId, userId: req.user._id, rating, title, body, orderId: verifiedPurchase ? orderId : undefined, status: 'pending' });
  created(res, review);
});

export const myReviews = asyncHandler(async (req, res) => {
  ok(res, await Review.find({ userId: req.user._id }).populate('productId', 'title slug images').sort({ createdAt: -1 }).lean());
});

export const returnOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, userId: req.user._id });
  if (!order) throw notFound('Order not found');
  if (!['delivered', 'shipped', 'confirmed'].includes(order.status)) throw new AppError(409, 'CONFLICT', 'This order is not eligible for return yet');
  const existing = await ReturnRequest.findOne({ orderId: order._id, status: { $in: ['requested', 'approved'] } });
  if (existing) throw new AppError(409, 'CONFLICT', 'A return request is already open for this order');
  const request = await ReturnRequest.create({ orderId: order._id, userId: req.user._id, reason: req.body.reason, details: req.body.details });
  order.timeline.push({ status: 'return-requested', note: req.body.reason });
  await order.save();
  created(res, request);
});

export const myReturns = asyncHandler(async (req, res) => {
  ok(res, await ReturnRequest.find({ userId: req.user._id }).populate('orderId', 'orderNumber status').sort({ createdAt: -1 }).lean());
});

export const notifications = asyncHandler(async (req, res) => {
  ok(res, await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(40).lean());
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  await Notification.updateOne({ _id: req.params.id, userId: req.user._id }, { readAt: new Date() });
  ok(res, { read: true });
});
