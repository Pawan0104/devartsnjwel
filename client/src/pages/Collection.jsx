import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { catalogApi } from '../api/endpoints.js';
import { errorMessage } from '../utils/format.js';
import {
  Breadcrumbs, Button, EmptyState, Pagination, Select, Skeleton,
} from '../components/ui.jsx';
import { ProductCard } from '../components/ProductCard.jsx';
import { QuickView } from '../components/QuickView.jsx';
import { SEO, breadcrumbJsonLd } from '../components/SEO.jsx';

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'popular', label: 'Most popular' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
];

export default function Collection() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [collection, setCollection] = useState(null);
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quickView, setQuickView] = useState(null);

  const queryString = searchParams.toString();
  const values = useMemo(() => Object.fromEntries(searchParams.entries()), [searchParams]);
  const page = Math.max(1, Number(values.page) || 1);

  useEffect(() => {
    let active = true;
    catalogApi.collection(slug).then((res) => { if (active) setCollection(res?.data || null); }).catch((e) => { if (active) setError(errorMessage(e)); });
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    let active = true;
    const params = { ...values, collection: slug };
    delete params.page;
    catalogApi.products({ ...params, page }).then((res) => {
      if (!active) return;
      setProducts(Array.isArray(res) ? res : []);
      setMeta(res?.meta || { page, totalPages: 0, total: 0 });
      setLoading(false);
    }).catch((e) => { if (active) { setError(errorMessage(e)); setLoading(false); } });
    return () => { active = false; };
  }, [slug, queryString, page]);

  const title = collection?.name || slug;
  const heroImage = collection?.banner || collection?.image;

  return (
    <>
      <SEO
        title={title}
        description={collection?.description || `Discover the ${title} at Devartsnjewels.`}
        path={`/collection/${slug}${queryString ? `?${queryString}` : ''}`}
        image={heroImage}
        jsonLd={breadcrumbJsonLd([{ label: title, to: `/collection/${slug}` }])}
      />
      <section className="relative isolate overflow-hidden bg-ink">
        {heroImage && <img src={heroImage} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />}
        <div className="container-aurelia relative py-20 text-white sm:py-28">
          <div className="[&_a:hover]:text-gold-light [&_span:last-child]:text-white/70"><Breadcrumbs items={[{ label: title }]} /></div>
          <p className="mt-10 text-[10px] uppercase tracking-[0.3em] text-gold-light">The edit</p>
          <h1 className="mt-4 max-w-3xl text-5xl leading-tight sm:text-6xl">{title}</h1>
          {collection?.description && <p className="mt-5 max-w-xl text-sm leading-8 text-white/80">{collection.description}</p>}
          <Link to="/shop" className="mt-8 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-gold-light hover:gap-3 transition-all">All jewellery <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>

      <div className="container-aurelia py-10 sm:py-14">
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
          <p className="text-xs uppercase tracking-[0.16em] text-muted">{meta.total || 0} {meta.total === 1 ? 'piece' : 'pieces'} in this collection</p>
          <label className="flex items-center gap-2 text-xs text-muted">
            Sort
            <Select value={values.sort || 'newest'} onChange={(e) => { const next = new URLSearchParams(searchParams); if (e.target.value && e.target.value !== 'newest') next.set('sort', e.target.value); else next.delete('sort'); next.delete('page'); setSearchParams(next); }} className="py-2 text-xs">
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </Select>
          </label>
        </div>

        {error && <EmptyState title="Collection unavailable" description={error} action={<Link to="/shop" className="btn-outline">Browse all jewellery</Link>} />}
        {loading && !error && (
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <div key={i}><Skeleton className="aspect-[4/5] w-full" /><Skeleton className="mt-5 h-5 w-2/3" /></div>)}
          </div>
        )}
        {!loading && !error && !products.length && (
          <EmptyState title="This collection is being prepared" description="Explore the rest of the atelier while we finish this edit." action={<Link to="/shop" className="btn-primary">View all jewellery</Link>} />
        )}
        {!loading && !error && products.length > 0 && (
          <>
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
              {products.map((product) => <ProductCard key={product._id} product={product} onQuickView={setQuickView} />)}
            </div>
            {meta.totalPages > 1 && <Pagination page={meta.page || page} totalPages={meta.totalPages} onChange={(p) => { const next = new URLSearchParams(searchParams); next.set('page', p); setSearchParams(next); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
          </>
        )}
        <div className="mt-12 text-center"><Button variant="outline" onClick={() => setSearchParams(new URLSearchParams())}>Clear filters</Button></div>
      </div>
      {quickView && <QuickView product={quickView} onClose={() => setQuickView(null)} />}
    </>
  );
}
