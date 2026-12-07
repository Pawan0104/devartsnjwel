# SEO & performance

## Implemented

- `react-helmet-async` sets per-route `<title>`, meta description, canonical URL, `og:*`, `twitter:*` and JSON-LD.
- Product pages emit `Product` structured data (name, image, SKU, brand, aggregateRating, offers with price/currency/availability).
- Category/product pages emit `BreadcrumbList` structured data; catalogue pages emit `ItemList`.
- `/api/seo/sitemap.xml` builds a sitemap from active products, categories, collections and static pages with `lastmod`.
- `public/robots.txt` allows crawling and points to the sitemap; admin/account routes disallowed via `robots` meta too.
- Semantic HTML (`header/nav/main/article/footer`), one `h1` per page, descriptive alt text, skip-to-content link.
- Images: responsive `srcSet` where available, `loading="lazy"`, `decoding="async"`, explicit width/height to reduce CLS; Cloudinary `f_auto,q_auto` transforms.
- Code splitting by route with `React.lazy`; vendor chunks in Vite config; gzip via compression middleware.
- Canonical host from `PUBLIC_URL` env; canonical URLs strip tracking params.

## SSR/prerender recommendation

A pure client-rendered SPA is weaker for crawlability and social previews because crawlers may not execute JavaScript before indexing, and social bots generally do not. Switching the whole stack to Next.js is unnecessary. A practical middle path:

1. Keep this React/Vite SPA as the application shell.
2. Add a **dynamic rendering/prerender layer** for public routes only: use a managed prerender service (Prerender.io / Rendertron) or `prerender-spa-plugin` at build time for `/`, `/shop`, static content pages and the top category/collection pages.
3. For product/category pages at scale, route crawlers through a small SSR renderer (e.g. Vite SSR entry using the same components and the REST API) or use a dynamic rendering service that snapshots the page and serves static HTML to bots while users get the SPA.
4. Keep `sitemap.xml` + structured data + canonical tags so indexing works even before full SSR.

If organic search is the primary acquisition channel and catalogue size is large, migrating the storefront to Next.js App Router (keeping the same Express REST API and Mongo models) is the long-term option. The admin panel can remain a Vite SPA.

## Performance checklist

- [x] Lazy-loaded route chunks
- [x] Lazy images with dimensions
- [x] Compressed API responses
- [x] Debounced search (300 ms) and filter navigation
- [x] Pagination + server-side filtering (no full-catalogue download)
- [ ] Image CDN transformations require Cloudinary credentials (local fallback in dev)
- [ ] Real-user monitoring / Core Web Vitals dashboard (add in production)
