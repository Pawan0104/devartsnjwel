import { Product, Category, Collection, ContentBlock } from '../models/index.js';
import { env } from '../config/env.js';

const STATIC = [
  ['/', 'weekly', '1.0'], ['/shop', 'daily', '0.9'], ['/about', 'monthly', '0.6'],
  ['/contact', 'monthly', '0.4'], ['/faq', 'monthly', '0.5'], ['/shipping', 'monthly', '0.4'],
  ['/returns-policy', 'monthly', '0.4'], ['/privacy', 'yearly', '0.3'], ['/terms', 'yearly', '0.3'],
];

export async function buildSitemap() {
  const [products, categories, collections, pages] = await Promise.all([
    Product.find({ isActive: true }).select('slug updatedAt').limit(5000).lean(),
    Category.find({ isActive: true }).select('slug updatedAt').lean(),
    Collection.find({ isActive: true }).select('slug updatedAt').lean(),
    ContentBlock.find({ isActive: true }).select('key updatedAt').lean(),
  ]);
  const urls = [
    ...STATIC.map(([path, changefreq, priority]) => ({ path, changefreq, priority, lastmod: new Date().toISOString() })),
    ...products.map((p) => ({ path: `/p/${p.slug}`, changefreq: 'weekly', priority: '0.8', lastmod: p.updatedAt })),
    ...categories.map((c) => ({ path: `/c/${c.slug}`, changefreq: 'daily', priority: '0.7', lastmod: c.updatedAt })),
    ...collections.map((c) => ({ path: `/collection/${c.slug}`, changefreq: 'weekly', priority: '0.7', lastmod: c.updatedAt })),
    ...pages.filter((p) => !['home', 'shop'].includes(p.key)).map((p) => ({ path: `/content/${p.key}`, changefreq: 'monthly', priority: '0.4', lastmod: p.updatedAt })),
  ];
  const base = env.publicUrl.replace(/\/$/, '');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${base}${u.path}</loc><lastmod>${new Date(u.lastmod).toISOString()}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`).join('\n')}\n</urlset>`;
  return xml;
}
