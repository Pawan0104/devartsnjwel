import crypto from 'node:crypto';
import { Product, Coupon, Cart, Order } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import { calcDiscount } from '../utils/money.js';
import { getSettings } from './settings.service.js';
import { resolveVariant } from './pricing.service.js';

export function ensureGuestToken(req, res) {
  let token = req.cookies?.cartToken;
  if (!token) {
    token = crypto.randomBytes(24).toString('hex');
    res.cookie('cartToken', token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 30 * 24 * 3600 * 1000 });
  }
  return token;
}

export async function getOrCreateCart(req, res) {
  const query = req.user ? { userId: req.user._id } : { guestToken: ensureGuestToken(req, res) };
  let cart = await Cart.findOne(query);
  if (!cart) cart = await Cart.create({ ...query, items: [] });
  return cart;
}

export async function validateCoupon(code, subtotalMinor, userId) {
  if (!code) return null;
  const coupon = await Coupon.findOne({ code: String(code).toUpperCase(), isActive: true }).lean();
  if (!coupon) throw new AppError(400, 'COUPON_INVALID', 'Coupon code is not valid');
  const now = new Date();
  if ((coupon.startsAt && now < coupon.startsAt) || (coupon.expiresAt && now > coupon.expiresAt)) {
    throw new AppError(400, 'COUPON_INVALID', 'Coupon has expired or is not active yet');
  }
  if (subtotalMinor < coupon.minSpendMinor) {
    throw new AppError(400, 'COUPON_INVALID', `Coupon requires a minimum spend of ${coupon.minSpendMinor / 100}`);
  }
  if (coupon.usedCount >= coupon.usageLimit) throw new AppError(400, 'COUPON_INVALID', 'Coupon usage limit reached');
  if (userId && coupon.perCustomerLimit) {
    const used = await Order.countDocuments({ userId, couponCode: coupon.code, paymentStatus: { $ne: 'failed' } });
    if (used >= coupon.perCustomerLimit) throw new AppError(400, 'COUPON_INVALID', 'You have already used this coupon');
  }
  return coupon;
}

export async function hydrateCart(cart) {
  const settings = await getSettings();
  const items = [];
  let subtotalMinor = 0;

  for (const stored of cart.items) {
    const product = await Product.findById(stored.productId).lean();
    if (!product) continue;
    let pricing;
    try {
      pricing = await resolveVariant(product, stored.configuration || {});
    } catch {
      // If an option was retired after being added, keep the stored price and flag it.
      pricing = { unitPriceMinor: stored.unitPriceMinor, attributes: stored.attributes, sku: stored.sku, variantId: stored.variantId };
    }
    const unitPriceMinor = pricing.unitPriceMinor;
    const lineTotalMinor = unitPriceMinor * stored.quantity;
    subtotalMinor += lineTotalMinor;
    items.push({
      ...stored.toObject?.() || stored,
      productId: product._id,
      title: product.title,
      slug: product.slug,
      image: product.images?.[0]?.url,
      unitPriceMinor,
      lineTotalMinor,
      attributes: pricing.attributes,
      variantId: pricing.variantId,
      isAvailable: product.isActive,
      madeToOrder: Boolean(product.madeToOrder),
      leadTimeDays: product.leadTimeDays || 7,
    });
  }

  const coupon = cart.couponCode ? await Coupon.findOne({ code: cart.couponCode, isActive: true }).lean() : null;
  const discountMinor = calcDiscount(subtotalMinor, coupon);
  const shippingMinor = items.length === 0 || subtotalMinor >= settings.freeShippingThresholdMinor ? 0 : settings.shippingFeeMinor;
  const taxMinor = Math.round((subtotalMinor - discountMinor) * (settings.taxRateBps || 0) / 10000);
  const totalMinor = Math.max(0, subtotalMinor - discountMinor + shippingMinor + taxMinor);

  return {
    items,
    coupon: coupon ? { code: coupon.code, type: coupon.type, value: coupon.value } : null,
    pricing: { subtotalMinor, discountMinor, shippingMinor, taxMinor, totalMinor },
    currency: settings.currency,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
  };
}

export async function mergeGuestCart(guestToken, userId) {
  if (!guestToken) return;
  const guest = await Cart.findOne({ guestToken }).lean();
  if (!guest || !guest.items.length) {
    await Cart.deleteOne({ guestToken });
    return;
  }
  let userCart = await Cart.findOne({ userId });
  if (!userCart) userCart = await Cart.create({ userId, items: [] });
  for (const item of guest.items) {
    const match = userCart.items.find((i) => String(i.variantId) === String(item.variantId));
    if (match) match.quantity = Math.min(20, match.quantity + item.quantity);
    else userCart.items.push(item);
  }
  await userCart.save();
  await Cart.deleteOne({ guestToken });
}

export async function addItemToCart(cart, { productId, configuration, quantity }) {
  const product = await Product.findById(productId).lean();
  if (!product || !product.isActive) throw new AppError(404, 'NOT_FOUND', 'Product is not available');
  const pricing = await resolveVariant(product, configuration || {});
  const existing = cart.items.find(
    (item) => String(item.variantId) === String(pricing.variantId),
  );
  if (existing) {
    existing.quantity = Math.min(20, existing.quantity + quantity);
  } else {
    cart.items.push({
      productId: product._id,
      variantId: pricing.variantId,
      title: product.title,
      slug: product.slug,
      image: product.images?.[0]?.url,
      sku: pricing.sku,
      configuration: pricing.configuration,
      attributes: pricing.attributes,
      unitPriceMinor: pricing.unitPriceMinor,
      quantity,
    });
  }
  cart.couponCode = undefined;
  await cart.save();
  return cart;
}
