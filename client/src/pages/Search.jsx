import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowRight, Search as SearchIcon, Sparkles } from 'lucide-react';
import { catalogApi } from '../api/endpoints.js';
import { errorMessage } from '../utils/format.js';
import {
  Breadcrumbs, Button, EmptyState, Input, Pagination, Select, Skeleton,
} from '../components/ui.jsx';
import { ProductCard } from '../components/ProductCard.jsx';
import { QuickView } from '../components/QuickView.jsx';
import { SEO } from '../components/SEO.jsx';

const POPULAR = ['Solitaire ring', 'Emerald', 'Gold', 'Birthstone', 'Personalised'];
const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'popular', label: 'Most popular' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
];

export default function Search() {
  const nav = useSelector((s) => s.catalog.nav);
  const [searchParams, setSearchParams] = useSearchParams();
  const [term, setTerm] = useState(searchParams.get('q') || '');
  const [products, setProducts] = useState([]);
  const [suggestions, setSuggestions] = useState({ products: [], categories: [] });
  const [meta, setMeta] = useState({ page: 1, totalPages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quickView, setQuickView] = useState(null);

  const queryString = searchParams.toString();
  const values = useMemo(() => Object.fromEntries(searchParams.entries()), [searchParams]);
  const q = values.q || '';
  const page = Math.max(1, Number(values.page) || 1);

  useEffect(() => { setTerm(q); }, [q]);

  useEffect(() => {
    let active = true;
    if (!q) {
      setProducts([]);
      setMeta({ page: 1, totalPages: 0, total: 0 });
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    setError('');
    const params = { ...values, q };
    delete params.page;
    catalogApi.products({ ...params, page }).then((res) => {
      if (!active) return;
      setProducts(Array.isArray(res) ? res : []);
      setMeta(res?.meta || { page, totalPages: 0, total: 0 });
      setLoading(false);
    }).catch((e) => { if (active) { setError(errorMessage(e)); setLoading(false); } });
    return () => { active = false; };
  }, [q, queryString, page]);

  useEffect(() => {
    let active = true;
    if (!q) { setSuggestions({ products: [], categories: [] }); return undefined; }
    catalogApi.suggest(q).then((res) => { if (active) setSuggestions(res?.data || { products: [], categories: [] }); }).catch(() => {});
    return () => { active = false; };
  }, [q]);

  const submit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams();
    if (term.trim()) next.set('q', term.trim());
    if (values.sort && values.sort !== 'newest') next.set('sort', values.sort);
    setSearchParams(next);
  };

  const changeParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setSearchParams(next);
  };

  return (
    <>
      <SEO title={q ? `Search: ${q}` : 'Search'} description="Find rings, necklaces, gemstones and gifts in the Devartsnjewels collection." path={`/search${queryString ? `?${queryString}` : ''}`} noindex={Boolean(q)} />
      <div className="container-aurelia py-10 sm:py-14">
        <Breadcrumbs items={[{ label: 'Search' }]} />
        <div className="mt-6 max-w-3xl">
          <p className="eyebrow mb-3">Discover</p>
          <h1 className="text-4xl sm:text-5xl">What are you looking for?</h1>
          <form onSubmit={submit} className="mt-7 flex gap-3">
            <label htmlFor="search-page-input" className="sr-only">Search the collection</label>
            <Input id="search-page-input" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Try “emerald ring” or “engraved bracelet”" className="flex-1" />
            <Button type="submit"><SearchIcon className="h-4 w-4" /> Search</Button>
          </form>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted">Popular:</span>
            {POPULAR.map((item) => (
              <button key={item} type="button" onClick={() => { setTerm(item); const next = new URLSearchParams(); next.set('q', item); setSearchParams(next); }} className="border border-line bg-white px-3 py-1.5 text-xs hover:border-gold">{item}</button>
            ))}
          </div>
        </div>

        {!q && (
          <div className="mt-14 grid gap-6 border-t border-line pt-10 md:grid-cols-2">
            <div>
              <p className="eyebrow mb-4">Explore categories</p>
              <div className="flex flex-wrap gap-3">
                {(nav?.menu || []).slice(0, 8).map((item) => <Link key={item._id} to={`/c/${item.slug}`} className="inline-flex items-center gap-2 border border-line bg-white px-4 py-2.5 text-sm hover:border-gold">{item.name}<ArrowRight className="h-3.5 w-3.5" /></Link>)}
              </div>
            </div>
            <div>
              <p className="eyebrow mb-4">Couldn’t find it?</p>
              <p className="text-sm leading-7 text-muted">Our concierge can source stones, settings and sizes that aren’t listed online.</p>
              <Link to="/contact" className="mt-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-gold-dark">Ask a concierge <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        )}

        {q && (
          <>
            {(suggestions.categories?.length > 0 || suggestions.products?.length > 0) && (
              <div className="mt-8 flex flex-wrap items-center gap-3 border-y border-line py-4 text-xs">
                <Sparkles className="h-4 w-4 text-gold" />
                <span className="text-muted">Related:</span>
                {suggestions.categories?.map((item) => <Link key={item._id} to={`/c/${item.slug}`} className="link-underline">{item.name}</Link>)}
                {suggestions.products?.slice(0, 3).map((item) => <Link key={item._id} to={`/p/${item.slug}`} className="link-underline">{item.title}</Link>)}
              </div>
            )}

            <div className="mt-9 mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
              <p className="text-xs uppercase tracking-[0.16em] text-muted">{loading ? 'Searching…' : `${meta.total || 0} results for “${q}”`}</p>
              <label className="flex items-center gap-2 text-xs text-muted">
                Sort
                <Select value={values.sort || 'newest'} onChange={(e) => changeParam('sort', e.target.value === 'newest' ? '' : e.target.value)} className="py-2 text-xs">
                  {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </Select>
              </label>
            </div>

            {error && <EmptyState title="Search is unavailable" description={error} action={<Button onClick={() => setSearchParams(new URLSearchParams(queryString))}>Try again</Button>} />}
            {loading && !error && (
              <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
                {[0, 1, 2, 3].map((i) => <div key={i}><Skeleton className="aspect-[4/5] w-full" /><Skeleton className="mt-5 h-5 w-2/3" /></div>)}
              </div>
            )}
            {!loading && !error && !products.length && (
              <EmptyState icon={SearchIcon} title="No matches found" description="Try a gemstone, a metal or a shorter phrase. You can also browse everything in the shop." action={<div className="flex flex-wrap justify-center gap-3"><Link to="/shop" className="btn-primary">Browse all jewellery</Link><Link to="/contact" className="btn-outline">Contact concierge</Link></div>} />
            )}
            {!loading && !error && products.length > 0 && (
              <>
                <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
                  {products.map((product) => <ProductCard key={product._id} product={product} onQuickView={setQuickView} />)}
                </div>
                {meta.totalPages > 1 && <Pagination page={meta.page || page} totalPages={meta.totalPages} onChange={(p) => { changeParam('page', p); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
              </>
            )}
          </>
        )}
      </div>
      {quickView && <QuickView product={quickView} onClose={() => setQuickView(null)} />}
    </>
  );
}
