import mongoose from 'mongoose';
import { makeSlug } from '../utils/slug.js';

const { Schema, model } = mongoose;

const seoSchema = new Schema({ title: String, description: String, canonical: String }, { _id: false });
const imageSchema = new Schema({
  url: { type: String, required: true },
  publicId: String,
  alt: String,
  isPrimary: { type: Boolean, default: false },
}, { _id: false });

const categorySchema = new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  description: String,
  image: String,
  parentId: { type: Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
  order: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true, index: true },
  attributes: [String],
  seo: seoSchema,
}, { timestamps: true });
categorySchema.index({ parentId: 1, order: 1 });

const collectionSchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  description: String,
  image: String,
  banner: String,
  productIds: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
  startDate: Date,
  endDate: Date,
  isActive: { type: Boolean, default: true, index: true },
  seo: seoSchema,
}, { timestamps: true });

const gemstoneSchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  type: { type: String, enum: ['natural', 'lab-grown', 'synthetic'], default: 'natural' },
  color: String,
  colorHex: String,
  birthMonth: String,
  image: String,
  pricePerCaratMinor: { type: Number, default: 0 },
  priceAdjustmentMinor: { type: Number, default: 0 },
  description: String,
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });

const metalSchema = new Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  colorHex: String,
  priceAdjustmentMinor: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });

const puritySchema = new Schema({
  name: { type: String, required: true, unique: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  multiplierBps: { type: Number, default: 10000 },
  priceAdjustmentMinor: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });

const optionSetSchema = new Schema({
  key: { type: String, required: true, unique: true, lowercase: true },
  label: { type: String, required: true },
  description: String,
  isRequired: { type: Boolean, default: false },
  values: [{
    value: { type: String, required: true },
    label: { type: String, required: true },
    priceAdjustmentMinor: { type: Number, default: 0 },
    multiplierBps: { type: Number, default: 10000 },
    meta: Schema.Types.Mixed,
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  }],
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const productSchema = new Schema({
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true },
  sku: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  story: String,
  categoryIds: [{ type: Schema.Types.ObjectId, ref: 'Category', index: true }],
  collectionIds: [{ type: Schema.Types.ObjectId, ref: 'Collection', index: true }],
  gemstoneIds: [{ type: Schema.Types.ObjectId, ref: 'Gemstone', index: true }],
  metalIds: [{ type: Schema.Types.ObjectId, ref: 'Metal', index: true }],
  occasion: [String],
  tags: [String],
  images: { type: [imageSchema], default: [] },
  video: new Schema({ url: String, publicId: String }, { _id: false }),
  basePriceMinor: { type: Number, required: true, min: 0 },
  compareAtPriceMinor: { type: Number, default: 0 },
  costMinor: { type: Number, default: 0 },
  currency: { type: String, default: 'INR' },
  weightGrams: Number,
  dimensions: String,
  ratingAvg: { type: Number, default: 0 },
  ratingCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true, index: true },
  isFeatured: { type: Boolean, default: false, index: true },
  isNewArrival: { type: Boolean, default: false, index: true },
  isPersonalizable: { type: Boolean, default: false, index: true },
  madeToOrder: { type: Boolean, default: false },
  leadTimeDays: { type: Number, default: 7 },
  customization: {
    enabled: { type: Boolean, default: false },
    options: { type: Schema.Types.Mixed, default: {} },
    allowEngraving: { type: Boolean, default: false },
    engravingPriceMinor: { type: Number, default: 0 },
  },
  seo: seoSchema,
}, { timestamps: true });
productSchema.index({ isActive: 1, isFeatured: 1, createdAt: -1 });
productSchema.index({ basePriceMinor: 1 });
productSchema.index({ title: 'text', tags: 'text' });

const variantSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  configurationKey: { type: String, required: true },
  attributes: Schema.Types.Mixed,
  sku: { type: String, required: true, unique: true },
  priceMinor: { type: Number, required: true },
  imageUrl: String,
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
variantSchema.index({ productId: 1, configurationKey: 1 }, { unique: true });

const inventorySchema = new Schema({
  variantId: { type: Schema.Types.ObjectId, ref: 'ProductVariant', required: true, unique: true },
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  quantity: { type: Number, default: 0 },
  reserved: { type: Number, default: 0 },
  lowStockThreshold: { type: Number, default: 5 },
  warehouse: { type: String, default: 'main' },
  trackInventory: { type: Boolean, default: true },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const bannerSchema = new Schema({
  title: String,
  subtitle: String,
  eyebrow: String,
  ctaLabel: String,
  ctaHref: String,
  image: String,
  mobileImage: String,
  placement: { type: String, enum: ['hero', 'category', 'promo'], default: 'hero', index: true },
  order: { type: Number, default: 0 },
  startsAt: Date,
  endsAt: Date,
  isActive: { type: Boolean, default: true, index: true },
}, { timestamps: true });
bannerSchema.index({ placement: 1, isActive: 1, order: 1 });

const settingsSchema = new Schema({
  key: { type: String, default: 'site', unique: true },
  storeName: { type: String, default: 'Devartsnjewels' },
  currency: { type: String, default: 'INR' },
  taxRateBps: { type: Number, default: 300 },
  shippingFeeMinor: { type: Number, default: 4900 },
  freeShippingThresholdMinor: { type: Number, default: 1500000 },
  codEnabled: { type: Boolean, default: true },
  onlinePaymentEnabled: { type: Boolean, default: false },
  whatsappNumber: { type: String, default: '918000000000' },
  announcement: { type: String, default: 'Complimentary insured shipping on orders above ₹15,000' },
  social: { type: Schema.Types.Mixed, default: {} },
  seoDefaults: { type: Schema.Types.Mixed, default: {} },
  maintenanceMode: { type: Boolean, default: false },
}, { timestamps: true });

const contentSchema = new Schema({
  key: { type: String, required: true, unique: true, lowercase: true },
  title: String,
  blocks: Schema.Types.Mixed,
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

for (const schema of [categorySchema, collectionSchema, gemstoneSchema, metalSchema, puritySchema, optionSetSchema, productSchema]) {
  schema.pre('validate', function autoSlug() {
    if (this.isModified('name') || this.isModified('title')) {
      const source = this.name || this.title;
      if (source && !this.slug) this.slug = makeSlug(source);
    }
  });
}

export const Category = model('Category', categorySchema);
export const Collection = model('Collection', collectionSchema);
export const Gemstone = model('Gemstone', gemstoneSchema);
export const Metal = model('Metal', metalSchema);
export const Purity = model('Purity', puritySchema);
export const OptionSet = model('OptionSet', optionSetSchema);
export const Product = model('Product', productSchema);
export const ProductVariant = model('ProductVariant', variantSchema);
export const Inventory = model('Inventory', inventorySchema);
export const Banner = model('Banner', bannerSchema);
export const SiteSettings = model('SiteSettings', settingsSchema);
export const ContentBlock = model('ContentBlock', contentSchema);
