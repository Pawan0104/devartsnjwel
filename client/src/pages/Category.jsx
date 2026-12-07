import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ChevronRight, SlidersHorizontal } from 'lucide-react';
import { catalogApi } from '../api/endpoints.js';
import { errorMessage } from '../utils/format.js';
import {
  Badge, Breadcrumbs, Button, EmptyState, Pagination, Select, Skeleton,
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

export default function Category() {
  const { slug } = useParams();
  const nav = useSelector((s) => s.catalog.nav);
  const [searchParams, setSearchParams] = useSearchParams();
  const [detail, setDetail] = useState(null);
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 0, total: 0 });
  const [options, setOptions] = useState({ gemstones: [], metals: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quickView, setQuickView] = useState(null);

  const queryString = searchParams.toString();
  const values = useMemo(() => Object.fromEntries(searchParams.entries()), [searchParams]);
  const page = Math.max(1, Number(values.page) || 1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setDetail(null);
    Promise.allSettled([
      catalogApi.category(slug),
      catalogApi.gemstones(),
      catalogApi.metals(),
    ]).then(([category, gems, metals]) => {
      if (!active) return;
      if (category.status === 'fulfilled') setDetail(category.value || null);
      else setError(errorMessage(category.reason));
      if (gems.status === 'fulfilled') setOptions((o) => ({ ...o, gemstones: Array.isArray(gems.value) ? gems.value : [] }));
      if (metals.status === 'fulfilled') setOptions((o) => ({ ...o, metals: Array.isArray(metals.value) ? metals.value : [] }));
    });
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    let active = true;
    const params = { ...values, category: slug };
    delete params.page;
    catalogApi.products({ ...params, page }).then((res) => {
      if (!active) return;
      setProducts(Array.isArray(res) ? res : []);
      setMeta(res?.meta || { page, totalPages: 0, total: 0 });
      setLoading(false);
    }).catch((e) => { if (active) { setError(errorMessage(e)); setProducts([]); setLoading(false); } });
    return () => { active = false; };
  }, [slug, queryString, page]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setSearchParams(next);
  };

  const category = detail?.category;
  const children = detail?.children || [];
  const navItem = nav?.menu?.find((item) => item.slug === slug);
  const title = category?.name || navItem?.name || slug;
  const crumbs = [{ label: title }];

  return (
    <>
      <SEO
        title={title}
        description={category?.description || `Explore ${title} at Devartsnjewels.`}
        path={`/c/${slug}${queryString ? `?${queryString}` : ''}`}
        image={category?.image}
        jsonLd={breadcrumbJsonLd([{ label: title, to: `/c/${slug}` }])}
      />
      <section className="relative isolate bg-[#F3EDE4]">
        <div className="container-aurelia grid gap-8 py-14 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <Breadcrumbs items={crumbs} />
            <p className="eyebrow mt-8 mb-4">The collection</p>
            <h1 className="text-5xl leading-tight sm:text-6xl">{title}</h1>
            {category?.description && <p className="mt-5 max-w-lg text-sm leading-8 text-muted">{category.description}</p>}
            {meta.total > 0 && <p className="mt-5 text-xs uppercase tracking-[0.16em] text-muted">{meta.total} pieces</p>}
          </div>
          <div className="relative aspect-[16/10] overflow-hidden bg-white">
            {category?.image ? <img src={category.image} alt={title} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center bg-gradient-to-br from-[#EDE2D0] to-[#D8C4A4]"><Badge tone="light">Devartsnjewels</Badge></div>}
          </div>
        </div>
      </section>

      <div className="container-aurelia py-10 sm:py-14">
        {children.length > 0 && (
          <div className="mb-10">
            <p className="eyebrow mb-4">Explore within {title}</p>
            <div className="flex flex-wrap gap-3">
              {children.map((child) => (
                <Link key={child._id} to={`/c/${child.slug}`} className="inline-flex items-center gap-2 border border-line bg-white px-4 py-2.5 text-sm transition hover:border-gold hover:text-gold-dark">
                  {child.name}<ChevronRight className="h-3.5 w-3.5" />
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
          <div className="flex flex-wrap items-center gap-3">
            <SlidersHorizontal className="h-4 w-4 text-gold" />
            <label className="flex items-center gap-2 text-xs text-muted">
              Gemstone
              <Select value={values.gemstone || ''} onChange={(e) => updateParam('gemstone', e.target.value)} className="py-2 text-xs">
                <option value="">All stones</option>
                {options.gemstones.map((g) => <option key={g._id} value={g.slug}>{g.name}</option>)}
              </Select>
            </label>
            <label className="flex items-center gap-2 text-xs text-muted">
              Metal
              <Select value={values.metal || ''} onChange={(e) => updateParam('metal', e.target.value)} className="py-2 text-xs">
                <option value="">All metals</option>
                {options.metals.map((m) => <option key={m._id} value={m.slug}>{m.name}</option>)}
              </Select>
            </label>
            {(values.gemstone || values.metal) && <button type="button" onClick={() => { setSearchParams(new URLSearchParams()); }} className="text-xs text-muted underline hover:text-gold-dark">Reset</button>}
          </div>
          <label className="flex items-center gap-2 text-xs text-muted">
            Sort
            <Select value={values.sort || 'newest'} onChange={(e) => updateParam('sort', e.target.value === 'newest' ? '' : e.target.value)} className="py-2 text-xs">
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </Select>
          </label>
        </div>

        {error && <EmptyState title="Something went wrong" description={error} action={<Link to="/shop" className="btn-outline">Browse all jewellery</Link>} />}
        {loading && !error && (
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <div key={i}><Skeleton className="aspect-[4/5] w-full" /><Skeleton className="mt-5 h-5 w-2/3" /></div>)}
          </div>
        )}
        {!loading && !error && !products.length && (
          <EmptyState title="No pieces in this edit yet" description="Try another filter or explore everything in the atelier." action={<Link to="/shop" className="btn-primary">View all jewellery</Link>} />
        )}
        {!loading && !error && products.length > 0 && (
          <>
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
              {products.map((product) => <ProductCard key={product._id} product={product} onQuickView={setQuickView} />)}
            </div>
            {meta.totalPages > 1 && (
              <Pagination page={meta.page || page} totalPages={meta.totalPages} onChange={(p) => { const next = new URLSearchParams(searchParams); next.set('page', p); setSearchParams(next); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
            )}
          </>
        )}
        <div className="mt-12 text-center"><Button variant="outline" onClick={() => setSearchParams(new URLSearchParams())}>Clear filters</Button></div>
      </div>
      {quickView && <QuickView product={quickView} onClose={() => setQuickView(null)} />}
    </>
  );
}
