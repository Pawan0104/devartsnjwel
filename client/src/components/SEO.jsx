import React from 'react';
import { Helmet } from 'react-helmet-async';
import { CURRENCY } from '../utils/format.js';

const SITE = 'Devartsnjewels';
const PUBLIC_URL = import.meta.env.VITE_PUBLIC_URL || window.location.origin;

export function SEO({ title, description, path = '/', image, type = 'website', jsonLd, noindex = false }) {
  const fullTitle = title ? `${title} | ${SITE}` : `${SITE} — Fine jewellery, made personal`;
  const canonical = `${PUBLIC_URL.replace(/\/$/, '')}${path}`;
  const ld = Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : [];
  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description || 'Hand-finished fine jewellery, made personal. Discover rings, earrings, necklaces and gifts from Devartsnjewels.'} />
      <link rel="canonical" href={canonical} />
      <meta name="robots" content={noindex ? 'noindex,nofollow' : 'index,follow'} />
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      {image && <meta property="og:image" content={image} />}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      {image && <meta name="twitter:image" content={image} />}
      {ld.map((data, i) => <script type="application/ld+json" key={i}>{JSON.stringify(data)}</script>)}
    </Helmet>
  );
}

export function productJsonLd(product) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    image: product.images?.map((i) => i.url),
    description: product.description,
    sku: product.sku,
    brand: { '@type': 'Brand', name: SITE },
    offers: {
      '@type': 'Offer',
      priceCurrency: product.currency || CURRENCY,
      price: (product.basePriceMinor / 100).toFixed(2),
      availability: product.isActive ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url: `${PUBLIC_URL.replace(/\/$/, '')}/p/${product.slug}`,
    },
    ...(product.ratingCount > 0 ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: product.ratingAvg, reviewCount: product.ratingCount } } : {}),
  };
}

export function breadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: PUBLIC_URL }, ...items.map((item, i) => ({ '@type': 'ListItem', position: i + 2, name: item.label, item: `${PUBLIC_URL.replace(/\/$/, '')}${item.to}` }))],
  };
}
