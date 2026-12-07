import { z } from 'zod';
import { AppError } from './AppError.js';

const objId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const password = z.string().min(8, 'Password must be at least 8 characters').max(72);

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().transform((v) => v.toLowerCase()),
  password,
  phone: z.string().min(8).max(20).optional(),
});

export const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

export const addressSchema = z.object({
  label: z.enum(['home', 'work', 'other']).default('home'),
  line1: z.string().min(3).max(160),
  line2: z.string().max(160).optional(),
  city: z.string().min(2).max(60),
  state: z.string().min(2).max(60),
  postalCode: z.string().min(3).max(12),
  country: z.string().min(2).max(60).default('India'),
  phone: z.string().min(8).max(20),
  isDefault: z.boolean().optional(),
});

export const quoteSchema = z.object({
  metal: z.string().optional(),
  purity: z.string().optional(),
  gemstone: z.string().optional(),
  shape: z.string().optional(),
  carat: z.string().optional(),
  setting: z.string().optional(),
  ringSize: z.string().optional(),
  diamondType: z.string().optional(),
  engraving: z.string().max(30).optional(),
});

export const cartItemSchema = z.object({
  productId: objId,
  configuration: quoteSchema.default({}),
  quantity: z.coerce.number().int().min(1).max(20).default(1),
});

export const checkoutQuoteSchema = z.object({
  shippingAddress: addressSchema,
  billingSameAsShipping: z.boolean().default(true),
  billingAddress: addressSchema.optional(),
  couponCode: z.string().max(30).optional(),
  paymentMethod: z.enum(['razorpay', 'cod']).default('razorpay'),
});

export const orderSchema = checkoutQuoteSchema.extend({
  email: z.string().email().optional(),
  notes: z.string().max(500).optional(),
});

export const couponSchema = z.object({
  code: z.string().min(3).max(30).transform((v) => v.toUpperCase()),
  type: z.enum(['percent', 'fixed']),
  value: z.coerce.number().int().positive(),
  minSpendMinor: z.coerce.number().int().min(0).default(0),
  maxDiscountMinor: z.coerce.number().int().min(0).default(0),
  usageLimit: z.coerce.number().int().min(1).default(1000),
  perCustomerLimit: z.coerce.number().int().min(1).default(1),
  startsAt: z.coerce.date().optional(),
  expiresAt: z.coerce.date(),
  isActive: z.boolean().default(true),
});

export const reviewSchema = z.object({
  productId: objId,
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().min(3).max(120),
  body: z.string().min(10).max(2000),
  orderId: objId.optional(),
});

export const productSchema = z.object({
  title: z.string().min(3).max(180),
  description: z.string().min(10),
  sku: z.string().min(2).max(60),
  basePriceMinor: z.coerce.number().int().positive(),
  compareAtPriceMinor: z.coerce.number().int().min(0).default(0),
  categoryIds: z.array(objId).default([]),
  collectionIds: z.array(objId).default([]),
  gemstoneIds: z.array(objId).default([]),
  metalIds: z.array(objId).default([]),
  occasion: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  images: z.array(z.object({ url: z.string().url(), publicId: z.string().optional(), alt: z.string().optional(), isPrimary: z.boolean().optional() })).default([]),
  video: z.object({ url: z.string().url(), publicId: z.string().optional() }).optional(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  isNewArrival: z.boolean().default(false),
  isPersonalizable: z.boolean().default(false),
  madeToOrder: z.boolean().default(false),
  leadTimeDays: z.coerce.number().int().min(0).default(7),
  customization: z.object({
    enabled: z.boolean().default(false),
    options: z.record(z.string(), z.array(z.string())).default({}),
    allowEngraving: z.boolean().default(false),
    engravingPriceMinor: z.coerce.number().int().min(0).default(0),
  }).default({ enabled: false, options: {}, allowEngraving: false, engravingPriceMinor: 0 }),
});

export const returnSchema = z.object({
  reason: z.enum(['damaged', 'wrong-item', 'size-issue', 'not-as-described', 'other']),
  details: z.string().min(10).max(1000),
});

export const validate = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    return next(new AppError(400, 'VALIDATION_ERROR', 'Invalid request', z.flattenError(result.error)));
  }
  req.body = result.data;
  next();
};

export const validateQuery = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.query);
  if (!result.success) {
    return next(new AppError(400, 'VALIDATION_ERROR', 'Invalid query', z.flattenError(result.error)));
  }
  req.query = result.data;
  next();
};
