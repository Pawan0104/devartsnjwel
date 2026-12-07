import crypto from 'node:crypto';
import { Order, Coupon, Notification } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { checkStock, reserveMany, releaseMany, commitMany } from './inventory.service.js';

const orderNumber = () => `AU-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

function allocate(totalMinor, weight, totalWeight) {
  if (!totalWeight) return 0;
  return Math.round((totalMinor * weight) / totalWeight);
}

export async function createOrderFromCart({ cart, hydrated, body, user, idempotencyKey }) {
  if (idempotencyKey) {
    const existing = await Order.findOne({ idempotencyKey }).lean();
    if (existing) return existing;
  }
  if (!hydrated.items.length) throw new AppError(400, 'VALIDATION_ERROR', 'Your cart is empty');

  for (const item of hydrated.items) {
    await checkStock(item.variantId, item.quantity, item);
  }

  const shippingAddress = body.shippingAddress;
  const billingAddress = body.billingSameAsShipping ? shippingAddress : body.billingAddress || shippingAddress;
  const subtotal = hydrated.pricing.subtotalMinor;
  const itemTotal = hydrated.items.reduce((sum, i) => sum + i.lineTotalMinor, 0);

  const items = hydrated.items.map((item) => {
    const taxMinor = allocate(hydrated.pricing.taxMinor, item.lineTotalMinor, itemTotal);
    const discountMinor = allocate(hydrated.pricing.discountMinor, item.lineTotalMinor, itemTotal);
    return {
      productId: item.productId,
      variantId: item.variantId,
      title: item.title,
      slug: item.slug,
      image: item.image,
      sku: item.sku,
      configuration: item.configuration,
      attributes: item.attributes,
      unitPriceMinor: item.unitPriceMinor,
      quantity: item.quantity,
      taxMinor,
      discountMinor,
      lineTotalMinor: item.unitPriceMinor * item.quantity + taxMinor - discountMinor,
    };
  });

  let reservations = [];
  let order;
  try {
    reservations = await reserveMany(items);
    order = await Order.create({
      orderNumber: orderNumber(),
      userId: user?._id || null,
      guestEmail: user?.email || body.email,
      status: body.paymentMethod === 'cod' ? 'confirmed' : 'pending',
      items,
      shippingAddress,
      billingAddress,
      pricing: hydrated.pricing,
      currency: hydrated.currency,
      couponCode: cart.couponCode || null,
      paymentMethod: body.paymentMethod,
      paymentStatus: 'pending',
      idempotencyKey: idempotencyKey || undefined,
      notes: body.notes,
      timeline: [{ status: 'created', note: 'Order placed' }],
    });
  } catch (err) {
    await releaseMany(reservations);
    if (err.code === 11000 && idempotencyKey) {
      const existing = await Order.findOne({ idempotencyKey }).lean();
      if (existing) return existing;
    }
    throw err;
  }

  if (cart.couponCode && subtotal > 0) {
    await Coupon.updateOne({ code: cart.couponCode }, { $inc: { usedCount: 1 } });
  }
  cart.items = [];
  cart.couponCode = undefined;
  await cart.save();

  if (user) {
    await Notification.create({ userId: user._id, type: 'order', title: 'Order placed', body: `Order ${order.orderNumber} has been placed.`, href: `/order/${order._id}` });
  }
  return order;
}

export async function markOrderPaid(orderId) {
  const order = await Order.findById(orderId);
  if (!order) throw new AppError(404, 'NOT_FOUND', 'Order not found');
  if (order.paymentStatus === 'paid') return order;
  order.paymentStatus = 'paid';
  order.status = order.status === 'pending' ? 'confirmed' : order.status;
  order.timeline.push({ status: 'paid', note: 'Payment received' });
  await order.save();
  const reservations = order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity }));
  await commitMany(reservations);
  if (order.userId) {
    await Notification.create({ userId: order.userId, type: 'payment', title: 'Payment confirmed', body: `Payment for ${order.orderNumber} was successful.`, href: `/order/${order._id}` });
  }
  return order;
}

export async function cancelOrder(order, reason = 'Cancelled by customer') {
  if (!['pending', 'confirmed'].includes(order.status)) {
    throw new AppError(409, 'CONFLICT', 'This order can no longer be cancelled');
  }
  order.status = 'cancelled';
  order.timeline.push({ status: 'cancelled', note: reason });
  await order.save();
  await releaseMany(order.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })));
  return order;
}
