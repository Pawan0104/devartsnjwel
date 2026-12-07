import crypto from 'node:crypto';
import { Payment, Order } from '../models/index.js';
import { razorpay } from '../config/razorpay.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { markOrderPaid } from './order.service.js';
import { getSettings } from './settings.service.js';

export async function createRazorpayOrder(order) {
  const settings = await getSettings();
  if (!razorpay || !settings.onlinePaymentEnabled) {
    throw new AppError(503, 'PAYMENT_FAILED', 'Online payment is not configured for this store. Please choose cash on delivery.');
  }
  if (order.paymentStatus !== 'pending' || order.paymentMethod !== 'razorpay') {
    throw new AppError(409, 'PAYMENT_FAILED', 'This order is not awaiting online payment');
  }
  const existing = await Payment.findOne({ orderId: order._id, status: 'created' }).lean();
  if (existing) return { keyId: env.razorpay.keyId, orderId: existing.providerOrderId, amount: existing.amountMinor, currency: existing.currency };

  const result = await razorpay.orders.create({
    amount: order.pricing.totalMinor,
    currency: order.currency || env.currency,
    receipt: order.orderNumber,
    notes: { orderId: String(order._id) },
  });
  await Payment.create({
    orderId: order._id,
    provider: 'razorpay',
    providerOrderId: result.id,
    amountMinor: result.amount,
    currency: result.currency,
    status: 'created',
  });
  return { keyId: env.razorpay.keyId, orderId: result.id, amount: result.amount, currency: result.currency };
}

export function verifySignature(payload, signature, secret = env.razorpay.keySecret) {
  if (!signature || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function verifyPayment({ orderId, paymentId, signature }) {
  const order = await Order.findById(orderId);
  if (!order) throw new AppError(404, 'NOT_FOUND', 'Order not found');
  if (order.paymentStatus === 'paid') return order;
  const payment = await Payment.findOne({ orderId }).sort({ createdAt: -1 }).lean();
  const payload = `${payment?.providerOrderId || orderId}|${paymentId}`;
  if (!verifySignature(payload, signature)) {
    await Payment.updateOne({ orderId }, { status: 'failed', failureReason: 'Signature mismatch' });
    throw new AppError(400, 'SIGNATURE_INVALID', 'Payment signature verification failed');
  }
  await Payment.updateOne(
    { orderId, providerPaymentId: { $exists: false } },
    { $set: { providerPaymentId: paymentId, status: 'captured', signatureVerifiedAt: new Date() } },
  );
  await markOrderPaid(orderId);
  return Order.findById(orderId).lean();
}

export async function handleWebhook(rawBody, signature) {
  if (!verifySignature(rawBody, signature, env.razorpay.webhookSecret || env.razorpay.keySecret)) {
    throw new AppError(400, 'SIGNATURE_INVALID', 'Webhook signature verification failed');
  }
  const event = JSON.parse(rawBody);
  if (event.event === 'payment.captured') {
    const paymentEntity = event.payload?.payment?.entity;
    const payment = await Payment.findOne({ providerPaymentId: paymentEntity?.id });
    if (payment && payment.status !== 'captured') {
      await Payment.updateOne({ _id: payment._id }, { status: 'captured', rawEvent: { id: paymentEntity.id, order_id: paymentEntity.order_id } });
      await markOrderPaid(payment.orderId);
    }
  }
  return { received: true };
}
