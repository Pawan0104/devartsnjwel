import { Product, Category, Collection, Gemstone, Metal, Purity, OptionSet, Inventory, Review } from '../models/index.js';
import { notFound } from '../utils/AppError.js';
import { ok } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateQuote } from '../services/pricing.service.js';
import { quoteToken } from '../utils/configKey.js';
import { env } from '../config/env.js';

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toInt = (v, fallback) => (v === undefined || v === '' ? fallback : Number(v));

async function categoryAndDescendants(slug) {
  const category = await Category.findOne({ slug, isActive: true }).lean();
  if (!category) return [];
  const children = await Category.find({ parentId: category._id, isActive: true }).select('_id').lean();
  const grandchildren = await Category.find({ parentId: { $in: children.map((c) => c._id) }, isActive: true }).select('_id').lean();
  return [category._id, ...children.map((c) => c._id), ...grandchildren.map((c) => c._id)];
}

export const getCategoryTree = asyncHandler(async (_req, res) => {
  const all = await Category.find({ isActive: true }).sort({ order: 1, name: 1 }).lean();
  const byParent = new Map();
  for (const category of all) {
    const key = category.parentId ? String(category.parentId) : 'root';
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key).push({ ...category, children: [] });
  }
  const build = (key) => (byParent.get(key) || []).map((c) => ({ ...c, children: build(String(c._id)) }));
  ok(res, build('root'));
});

export const getCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug, isActive: true }).lean();
  if (!category) throw notFound('Category not found');
  const ids = await categoryAndDescendants(req.params.slug);
  const children = await Category.find({ parentId: category._id, isActive: true }).sort({ order: 1 }).lean();
  ok(res, { category, children, categoryIds: ids });
});

export const listProducts = asyncHandler(async (req, res) => {
  const q = req.query.q ? { $regex: escapeRegex(req.query.q), $options: 'i' } : undefined;
  const searchOr = q ? { $or: [{ title: q }, { tags: q }, { sku: q }] } : null;
  const filter = { isActive: true };

  if (req.query.category) {
    const ids = await categoryAndDescendants(req.query.category);
    if (!ids.length) return ok(res, [], { page: 1, limit: 12, total: 0, totalPages: 0 });
    filter.categoryIds = { $in: ids };
  }
  if (req.query.subcategory) {
    const ids = await categoryAndDescendants(req.query.subcategory);
    filter.categoryIds = { $in: ids };
  }
  for (const [queryKey, model, field] of [
    ['collection', Collection, 'collectionIds'], ['gemstone', Gemstone, 'gemstoneIds'], ['metal', Metal, 'metalIds'],
  ]) {
    if (req.query[queryKey]) {
      const doc = await model.findOne({ slug: req.query[queryKey], isActive: true }).lean();
      if (!doc) return ok(res, [], { page: 1, limit: 12, total: 0, totalPages: 0 });
      filter[field] = doc._id;
    }
  }
  if (req.query.purity) filter['customization.options.purity'] = req.query.purity;
  if (req.query.diamondType) filter['customization.options.diamondType'] = req.query.diamondType;
  if (req.query.shape) filter['customization.options.shape'] = req.query.shape;
  if (req.query.setting) filter['customization.options.setting'] = req.query.setting;
  if (req.query.occasion) filter.occasion = req.query.occasion;
  if (req.query.personalised === 'true') filter.isPersonalizable = true;
  if (req.query.featured === 'true') filter.isFeatured = true;
  if (req.query.newArrival === 'true') filter.isNewArrival = true;
  if (req.query.minPrice || req.query.maxPrice) {
    filter.basePriceMinor = {};
    if (req.query.minPrice) filter.basePriceMinor.$gte = Math.round(Number(req.query.minPrice) * 100);
    if (req.query.maxPrice) filter.basePriceMinor.$lte = Math.round(Number(req.query.maxPrice) * 100);
  }
  if (req.query.availability === 'in-stock') {
    const stocked = await Inventory.find({ $expr: { $gt: [{ $subtract: ['$quantity', '$reserved'] }, 0] }, isActive: true }).select('productId').lean();
    const stockOr = { $or: [{ madeToOrder: true }, { _id: { $in: stocked.map((i) => i.productId) } }] };
    if (searchOr) filter.$and = [searchOr, stockOr];
    else Object.assign(filter, stockOr);
  } else if (searchOr) {
    Object.assign(filter, searchOr);
  }

  const page = Math.max(1, toInt(req.query.page, 1));
  const limit = Math.min(48, Math.max(1, toInt(req.query.limit, 12)));
  const sortMap = {
    newest: { createdAt: -1 }, price_asc: { basePriceMinor: 1 }, price_desc: { basePriceMinor: -1 },
    popular: { ratingCount: -1, ratingAvg: -1 }, rating: { ratingAvg: -1 }, name: { title: 1 },
  };
  const sort = sortMap[req.query.sort] || sortMap.newest;
  const [items, total] = await Promise.all([
    Product.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).lean(),
    Product.countDocuments(filter),
  ]);
  ok(res, items, { page, limit, total, totalPages: Math.ceil(total / limit) });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, isActive: true })
    .populate('categoryIds', 'name slug parentId')
    .populate('collectionIds', 'name slug')
    .populate('gemstoneIds', 'name slug color birthMonth')
    .populate('metalIds', 'name slug colorHex')
    .lean();
  if (!product) throw notFound('Product not found');
  const keys = Object.keys(product.customization?.options || {});
  const optionSets = await OptionSet.find({ key: { $in: keys }, isActive: true }).lean();
  const related = await Product.find({
    _id: { $ne: product._id }, isActive: true,
    $or: [{ categoryIds: { $in: product.categoryIds } }, { gemstoneIds: { $in: product.gemstoneIds } }],
  }).limit(8).lean();
  ok(res, { product, optionSets, related });
});

export const quote = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id).lean();
  if (!product || !product.isActive) throw notFound('Product not found');
  const result = await calculateQuote(product, req.body);
  ok(res, { ...result, token: quoteToken({ ...result }, env.jwtSecret) });
});

export const listReviews = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug }).lean();
  if (!product) throw notFound('Product not found');
  const reviews = await Review.find({ productId: product._id, status: 'approved' }).sort({ createdAt: -1 }).limit(50).lean();
  ok(res, reviews);
});

export const searchSuggest = asyncHandler(async (req, res) => {
  const term = escapeRegex(req.query.q || '');
  const [products, categories] = await Promise.all([
    Product.find({ isActive: true, title: { $regex: term, $options: 'i' } }).select('title slug images basePriceMinor').limit(6).lean(),
    Category.find({ isActive: true, name: { $regex: term, $options: 'i' } }).select('name slug').limit(4).lean(),
  ]);
  ok(res, { products, categories });
});

export const listCollections = asyncHandler(async (_req, res) => {
  ok(res, await Collection.find({ isActive: true }).sort({ createdAt: -1 }).lean());
});

export const getCollection = asyncHandler(async (req, res) => {
  const collection = await Collection.findOne({ slug: req.params.slug, isActive: true }).lean();
  if (!collection) throw notFound('Collection not found');
  ok(res, collection);
});

export const listOptions = asyncHandler(async (req, res) => {
  const map = {
    gemstones: Gemstone, metals: Metal, purities: Purity, 'option-sets': OptionSet,
  };
  const Model = map[req.params.resource];
  if (!Model) throw notFound('Unknown option resource');
  ok(res, await Model.find({ isActive: true }).sort({ createdAt: 1 }).lean());
});
