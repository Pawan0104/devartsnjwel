import { Router } from 'express';
import {
  getNavigation, listBanners, getContent, getPublicSettings, sitemap, robots,
  whatsappConfig, updateSettings, upload,
} from '../controllers/content.controller.js';
import { requirePermission } from '../middleware/auth.js';
import { uploadLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.get('/nav', getNavigation);
router.get('/banners', listBanners);
router.get('/content/:key', getContent);
router.get('/settings/public', getPublicSettings);
router.get('/seo/sitemap.xml', sitemap);
router.get('/seo/robots.txt', robots);
router.get('/whatsapp/config', whatsappConfig);
router.patch('/settings', requirePermission('settings:write'), updateSettings);
router.post('/uploads/image', uploadLimiter, requirePermission('product:write'), upload);
router.post('/uploads/video', uploadLimiter, requirePermission('product:write'), upload);

export default router;
