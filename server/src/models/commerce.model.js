import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const cartItemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  variantId: { type: Schema.Types.ObjectId, ref: 'ProductVariant', required: true },
  title: String,
  slug: String,
  image: String,
  sku: String,
  configuration: Schema.Types.Mixed,
  attributes: Schema.Types.Mixed,
  unitPriceMinor: { type: Number, required: true },
  quantity: { type: Number, default: 1 },
}, { _id: true });

const cartSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
  guestToken: { type: String, unique: true, sparse: true, index: true },
  items: [cartItemSchema],
  couponCode: String,
}, { timestamps: true });

const wishlistSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  items: [{ productId: { type: Schema.Types.ObjectId, ref: 'Product' }, addedAt: { type: Date, default: Date.now } }],
}, { timestamps: true });

const couponSchema = new Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  type: { type: String, enum: ['percent', 'fixed'], required: true },
  value: { type: Number, required: true },
  minSpendMinor: { type: Number, default: 0 },
  maxDiscountMinor: { type: Number, default: 0 },
  usageLimit: { type: Number, default: 1000 },
  usedCount: { type: Number, default: 0 },
  perCustomerLimit: { type: Number, default: 1 },
  startsAt: Date,
  expiresAt: { type: Date, required: true, index: true },
  appliesTo: { categoryIds: [Schema.Types.ObjectId], productIds: [Schema.Types.ObjectId] },
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });

const addressSnapshot = new Schema({
  label: String, line1: String, line2: String, city: String, state: String,
  postalCode: String, country: String, phone: String,
}, { _id: false });

const orderItemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product' },
  variantId: { type: Schema.Types.ObjectId, ref: 'ProductVariant' },
  title: String,
  slug: String,
  image: String,
  sku: String,
  configuration: Schema.Types.Mixed,
  attributes: Schema.Types.Mixed,
  unitPriceMinor: Number,
  quantity: Number,
  taxMinor: Number,
  discountMinor: Number,
  lineTotalMinor: Number,
}, { _id: true });

const orderSchema = new Schema({
  orderNumber: { type: String, required: true, unique: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  guestEmail: String,
  status: { type: String, enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'], default: 'pending', index: true },
  items: [orderItemSchema],
  shippingAddress: addressSnapshot,
  billingAddress: addressSnapshot,
  pricing: {
    subtotalMinor: Number, discountMinor: Number, shippingMinor: Number,
    taxMinor: Number, totalMinor: Number,
  },
  currency: { type: String, default: 'INR' },
  couponCode: String,
  paymentMethod: { type: String, enum: ['razorpay', 'cod'], default: 'razorpay' },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'failed', 'refunded'], default: 'pending', index: true },
  idempotencyKey: { type: String, unique: true, sparse: true },
  notes: String,
  timeline: [{ status: String, at: { type: Date, default: Date.now }, note: String }],
  tracking: { provider: String, awb: String, url: String },
}, { timestamps: true });
orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ guestEmail: 1 });

const paymentSchema = new Schema({
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  provider: { type: String, default: 'razorpay' },
  providerOrderId: String,
  providerPaymentId: { type: String, unique: true, sparse: true },
  amountMinor: Number,
  currency: String,
  status: { type: String, enum: ['created', 'authorized', 'captured', 'failed', 'refunded'], default: 'created' },
  signatureVerifiedAt: Date,
  failureReason: String,
  rawEvent: Schema.Types.Mixed,
}, { timestamps: true });

const reviewSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  orderId: { type: Schema.Types.ObjectId, ref: 'Order' },
  rating: { type: Number, min: 1, max: 5, required: true },
  title: String,
  body: String,
  images: [String],
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  helpfulCount: { type: Number, default: 0 },
}, { timestamps: true });
reviewSchema.index({ userId: 1, productId: 1 }, { unique: true });

const returnSchema = new Schema({
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  itemIndex: { type: Number, default: 0 },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  reason: { type: String, required: true },
  details: String,
  images: [String],
  status: { type: String, enum: ['requested', 'approved', 'rejected', 'completed'], default: 'requested', index: true },
  refundId: { type: Schema.Types.ObjectId, ref: 'Refund' },
  decidedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  decidedAt: Date,
}, { timestamps: true });

const refundSchema = new Schema({
  returnId: { type: Schema.Types.ObjectId, ref: 'ReturnRequest', required: true },
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  paymentId: { type: Schema.Types.ObjectId, ref: 'Payment' },
  amountMinor: { type: Number, required: true },
  providerRefundId: String,
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
  notes: String,
}, { timestamps: true });

export const Cart = model('Cart', cartSchema);
export const Wishlist = model('Wishlist', wishlistSchema);
export const Coupon = model('Coupon', couponSchema);
export const Order = model('Order', orderSchema);
export const Payment = model('Payment', paymentSchema);
export const Review = model('Review', reviewSchema);
export const ReturnRequest = model('ReturnRequest', returnSchema);
export const Refund = model('Refund', refundSchema);
