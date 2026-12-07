import { Banner, ContentBlock, Category, Collection, Gemstone, SiteSettings } from '../models/index.js';
import { env } from '../config/env.js';
import { ok, created } from '../utils/response.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { notFound } from '../utils/AppError.js';
import { buildSitemap } from '../services/seo.service.js';
import { getSettings, clearSettingsCache } from '../services/settings.service.js';
import { audit } from '../middleware/audit.js';
import { singleUpload, storeFile } from '../middleware/upload.js';

const activeWindow = () => ({
  isActive: true,
  $and: [
    { $or: [{ startsAt: { $exists: false } }, { startsAt: null }, { startsAt: { $lte: new Date() } }] },
    { $or: [{ endsAt: { $exists: false } }, { endsAt: null }, { endsAt: { $gte: new Date() } }] },
  ],
});

export const getNavigation = asyncHandler(async (_req, res) => {
  const [categories, collections, gemstones] = await Promise.all([
    Category.find({ isActive: true }).sort({ order: 1, name: 1 }).lean(),
    Collection.find({ isActive: true }).sort({ createdAt: -1 }).limit(12).lean(),
    Gemstone.find({ isActive: true }).sort({ name: 1 }).lean(),
  ]);
  const roots = categories.filter((c) => !c.parentId);
  const menu = roots.map((root) => ({
    ...root,
    children: categories.filter((c) => String(c.parentId) === String(root._id)).map((child) => ({
      ...child,
      children: categories.filter((c) => String(c.parentId) === String(child._id)),
    })),
  }));
  ok(res, { menu, collections, gemstones });
});

export const listBanners = asyncHandler(async (req, res) => {
  const filter = { ...activeWindow() };
  if (req.query.placement) filter.placement = req.query.placement;
  ok(res, await Banner.find(filter).sort({ order: 1 }).lean());
});

export const getContent = asyncHandler(async (req, res) => {
  const block = await ContentBlock.findOne({ key: req.params.key, isActive: true }).lean();
  if (!block) throw notFound('Content not found');
  ok(res, block);
});

export const getPublicSettings = asyncHandler(async (_req, res) => {
  const settings = await getSettings();
  ok(res, {
    storeName: settings.storeName,
    currency: settings.currency,
    announcement: settings.announcement,
    codEnabled: settings.codEnabled,
    onlinePaymentEnabled: settings.onlinePaymentEnabled && Boolean(env.razorpay.enabled),
    whatsappNumber: settings.whatsappNumber,
    freeShippingThresholdMinor: settings.freeShippingThresholdMinor,
    taxRateBps: settings.taxRateBps,
  });
});

export const sitemap = asyncHandler(async (_req, res) => {
  res.type('application/xml').send(await buildSitemap());
});

export const robots = asyncHandler(async (_req, res) => {
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /account\nDisallow: /checkout\nDisallow: /cart\n\nSitemap: ${env.publicUrl}/api/seo/sitemap.xml\n`);
});

export const whatsappConfig = asyncHandler(async (_req, res) => {
  const settings = await getSettings();
  ok(res, { number: settings.whatsappNumber, link: `https://wa.me/${settings.whatsappNumber}` });
});

export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await SiteSettings.findOne({ key: 'site' }) || await SiteSettings.create({ key: 'site' });
  const before = JSON.parse(JSON.stringify(settings.toObject()));
  Object.assign(settings, req.body);
  await settings.save();
  clearSettingsCache();
  await audit(req, 'update', 'settings', 'site', before, req.body);
  ok(res, settings);
});

export const upload = [singleUpload, asyncHandler(async (req, res) => {
  const folder = req.query.folder === 'banners' ? 'banners' : 'products';
  const result = await storeFile(req.file, folder);
  created(res, result);
})];
