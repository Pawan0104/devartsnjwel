import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ChevronDown, LayoutGrid, List, Search, SlidersHorizontal, X,
} from 'lucide-react';
import { catalogApi } from '../api/endpoints.js';
import { clearFilters, setFilters } from '../store/catalogSlice.js';
import { setFilterDrawer } from '../store/uiSlice.js';
import { cx, errorMessage } from '../utils/format.js';
import {
  Breadcrumbs, Button, Drawer, EmptyState, Pagination, SectionHeading, Select, Skeleton,
} from '../components/ui.jsx';
import { ProductCard } from '../components/ProductCard.jsx';
import { QuickView } from '../components/QuickView.jsx';
import { SEO } from '../components/SEO.jsx';

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'popular', label: 'Most popular' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
  { value: 'name', label: 'Name: A to Z' },
];

const STATIC_GROUPS = [
  {
    key: 'occasion', label: 'Occasion',
    options: ['Everyday', 'Gift', 'Wedding'].map((v) => ({ value: v, label: v })),
  },
  {
    key: 'availability', label: 'Availability',
    options: [{ value: 'in-stock', label: 'In stock' }],
  },
];

const FILTER_LABELS = {
  q: 'Search', category: 'Category', collection: 'Collection', gemstone: 'Gemstone',
  metal: 'Metal', purity: 'Purity', diamondType: 'Diamond type', shape: 'Shape',
  occasion: 'Occasion', availability: 'Availability', minPrice: 'Min price', maxPrice: 'Max price',
};

function flattenCategories(menu = []) {
  return menu.flatMap((item) => [item, ...(item.children || []), ...((item.children || []).flatMap((c) => c.children || []))]);
}

function FilterGroup({ group, values, onChange, open, onToggle, idPrefix }) {
  return (
    <div className="border-b border-line py-4">
      <button type="button" onClick={() => onToggle(group.key)} aria-expanded={open} className="flex w-full items-center justify-between text-left text-xs font-semibold uppercase tracking-[0.16em]">
        {group.label}
        <ChevronDown className={cx('h-4 w-4 text-gold transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="mt-4 space-y-2.5">
          {group.options.map((option) => (
            <label key={option.value} htmlFor={`${idPrefix}-${group.key}-${option.value}`} className="flex cursor-pointer items-center gap-3 text-sm text-muted hover:text-ink">
              <input
                id={`${idPrefix}-${group.key}-${option.value}`}
                type="checkbox"
                checked={values.includes(String(option.value))}
                onChange={() => onChange(option.value)}
                className="h-4 w-4 accent-gold"
              />
              {option.label}
              {option.count !== undefined && <span className="ml-auto text-xs text-muted">({option.count})</span>}
            </label>
          ))}
          {!group.options.length && <p className="text-xs text-muted">No options available.</p>}
        </div>
      )}
    </div>
  );
}

export default function Shop() {
  const dispatch = useDispatch();
  const nav = useSelector((s) => s.catalog.nav);
  const filterDrawerOpen = useSelector((s) => s.ui.filterDrawerOpen);
  const [searchParams, setSearchParams] = useSearchParams();
  const [options, setOptions] = useState({ gemstones: [], metals: [], purities: [], optionSets: [], collections: [] });
  const [openGroups, setOpenGroups] = useState({ category: true, gemstone: true, metal: false, price: true });
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState('grid');
  const [quickView, setQuickView] = useState(null);
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [term, setTerm] = useState(searchParams.get('q') || '');

  const queryString = searchParams.toString();
  const values = useMemo(() => Object.fromEntries(searchParams.entries()), [searchParams]);
  const page = Math.max(1, Number(values.page) || 1);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      catalogApi.gemstones(), catalogApi.metals(), catalogApi.purities(),
      catalogApi.optionSets(), nav?.collections ? Promise.resolve({ data: nav.collections }) : catalogApi.collections(),
    ]).then(([gems, metals, purities, sets, collections]) => {
      if (!active) return;
      const list = (result) => (result.status === 'fulfilled' && Array.isArray(result.value) ? result.value : []);
      setOptions({
        gemstones: list(gems), metals: list(metals), purities: list(purities),
        optionSets: list(sets), collections: list(collections),
      });
    });
    return () => { active = false; };
  }, [nav?.collections]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = { ...values };
    delete params.page;
    catalogApi.products({ ...params, page }).then((res) => {
      if (!active) return;
      setProducts(Array.isArray(res) ? res : []);
      setMeta(res?.meta || { page, totalPages: 0, total: 0 });
      setLoading(false);
    }).catch((e) => {
      if (!active) return;
      setProducts([]);
      setError(errorMessage(e));
      setLoading(false);
    });
    return () => { active = false; };
  }, [queryString, page]);

  useEffect(() => { setMinPrice(values.minPrice || ''); setMaxPrice(values.maxPrice || ''); setTerm(values.q || ''); }, [values.minPrice, values.maxPrice, values.q]);

  const updateParam = (key, value, options = {}) => {
    const next = new URLSearchParams(searchParams);
    if (value === '' || value === null || value === undefined) next.delete(key);
    else next.set(key, String(value));
    if (!options.keepPage) next.delete('page');
    setSearchParams(next);
  };

  // The catalogue API accepts one value per filter key, so choosing another
  // option replaces the current selection rather than adding to it.
  const toggleValue = (key, value) => {
    const next = values[key] === String(value) ? '' : value;
    dispatch(setFilters({ [key]: next ? [next] : [] }));
    updateParam(key, next);
  };

  const splitValues = (key) => (values[key] ? [values[key]] : []);
  const optionValues = (key) => {
    const found = options.optionSets.find((s) => s.key === key);
    return (found?.values || []).filter((v) => v.isActive !== false).map((v) => ({ value: v.value, label: v.label }));
  };

  const groups = [
    {
      key: 'category', label: 'Category',
      options: flattenCategories(nav?.menu).map((c) => ({ value: c.slug, label: c.name })),
    },
    {
      key: 'collection', label: 'Collection',
      options: options.collections.map((c) => ({ value: c.slug, label: c.name })),
    },
    {
      key: 'gemstone', label: 'Gemstone',
      options: options.gemstones.map((g) => ({ value: g.slug, label: g.name })),
    },
    {
      key: 'metal', label: 'Metal',
      options: options.metals.map((m) => ({ value: m.slug, label: m.name })),
    },
    { key: 'purity', label: 'Purity', options: optionValues('purity').length ? optionValues('purity') : options.purities.map((p) => ({ value: p.slug, label: p.name })) },
    { key: 'diamondType', label: 'Diamond type', options: optionValues('diamondType') },
    { key: 'shape', label: 'Gemstone shape', options: optionValues('shape') },
    ...STATIC_GROUPS,
  ];

  const priceGroup = {
    key: 'price', label: 'Price',
    content: (
      <form onSubmit={(e) => { e.preventDefault(); updateParam('minPrice', minPrice); updateParam('maxPrice', maxPrice); }} className="mt-4 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <label className="block"><span className="sr-only">Minimum price</span><input type="number" min="0" inputMode="numeric" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="Min" className="field px-3 py-2" /></label>
          <label className="block"><span className="sr-only">Maximum price</span><input type="number" min="0" inputMode="numeric" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Max" className="field px-3 py-2" /></label>
        </div>
        <Button type="submit" variant="outline" className="w-full py-2.5">Apply price</Button>
      </form>
    ),
  };

  const filterPanel = (prefix) => (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-[0.16em]">Refine</p>
        <button type="button" onClick={() => { dispatch(clearFilters()); setSearchParams(new URLSearchParams()); }} className="text-xs text-muted hover:text-gold-dark">Clear all</button>
      </div>
      <div className="border-t border-line">
        <div className="border-b border-line py-4">
          <button type="button" onClick={() => setOpenGroups((g) => ({ ...g, price: !g.price }))} aria-expanded={!!openGroups.price} className="flex w-full items-center justify-between text-left text-xs font-semibold uppercase tracking-[0.16em]">
            Price <ChevronDown className={cx('h-4 w-4 text-gold transition-transform', openGroups.price && 'rotate-180')} />
          </button>
          {openGroups.price && priceGroup.content}
        </div>
        {groups.filter((g) => g.options.length).map((group) => (
          <FilterGroup
            key={group.key}
            group={group}
            idPrefix={prefix}
            values={splitValues(group.key)}
            open={!!openGroups[group.key]}
            onToggle={(key) => setOpenGroups((g) => ({ ...g, [key]: !g[key] }))}
            onChange={(value) => toggleValue(group.key, value)}
          />
        ))}
      </div>
    </div>
  );

  const chips = Object.entries(values).filter(([key, value]) => key !== 'page' && value && key !== 'sort' && FILTER_LABELS[key]);
  const activeCount = chips.length;

  const submitSearch = (e) => {
    e.preventDefault();
    updateParam('q', term.trim());
  };

  return (
    <>
      <SEO title={values.q ? `Search results for ${values.q}` : 'Shop fine jewellery'} description="Browse rings, earrings, necklaces and bracelets. Filter by gemstone, metal, occasion and price." path={`/shop${queryString ? `?${queryString}` : ''}`} />
      <div className="container-aurelia py-10 sm:py-14">
        <Breadcrumbs items={[{ label: values.q ? 'Search' : 'Shop', to: values.q ? '/search' : undefined }, ...(values.category ? [{ label: categoriesLabel(values.category, nav) }] : [])]} />
        <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
          <SectionHeading eyebrow="The collection" title={values.q ? `Results for “${values.q}”` : 'All jewellery'} description={meta.total ? `${meta.total} ${meta.total === 1 ? 'piece' : 'pieces'} to discover` : 'Discover pieces made for your story.'} />
          <div className="flex flex-wrap items-center gap-3 pb-10">
            <form onSubmit={submitSearch} className="relative">
              <label htmlFor="shop-search" className="sr-only">Search products</label>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input id="shop-search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search jewellery" className="field py-2.5 pl-9 pr-3" />
            </form>
            <button type="button" onClick={() => dispatch(setFilterDrawer(true))} className="inline-flex items-center gap-2 border border-line bg-white px-4 py-2.5 text-xs uppercase tracking-[0.12em] lg:hidden">
              <SlidersHorizontal className="h-4 w-4" /> Filters{activeCount ? ` (${activeCount})` : ''}
            </button>
            <div className="hidden items-center border border-line bg-white sm:flex" role="group" aria-label="View style">
              <button type="button" onClick={() => setView('grid')} aria-label="Grid view" aria-pressed={view === 'grid'} className={cx('grid h-10 w-10 place-items-center', view === 'grid' ? 'bg-ink text-white' : 'text-muted hover:text-ink')}><LayoutGrid className="h-4 w-4" /></button>
              <button type="button" onClick={() => setView('list')} aria-label="List view" aria-pressed={view === 'list'} className={cx('grid h-10 w-10 place-items-center', view === 'list' ? 'bg-ink text-white' : 'text-muted hover:text-ink')}><List className="h-4 w-4" /></button>
            </div>
          </div>
        </div>

        <div className="grid gap-10 lg:grid-cols-[240px_1fr]">
          <aside className="hidden lg:block">{filterPanel('desktop')}</aside>
          <div>
            <div className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
              <div className="flex flex-wrap items-center gap-2">
                {chips.map(([key, value]) => (
                  <span key={key} className="inline-flex items-center gap-2 border border-line bg-white px-3 py-1.5 text-xs">
                    <span className="text-muted">{FILTER_LABELS[key]}:</span> {value.split(',').join(', ')}
                    <button type="button" onClick={() => updateParam(key, '')} aria-label={`Remove ${FILTER_LABELS[key]} filter`}><X className="h-3 w-3 hover:text-gold-dark" /></button>
                  </span>
                ))}
                {activeCount > 0 && <button type="button" onClick={() => { dispatch(clearFilters()); setSearchParams(new URLSearchParams()); }} className="text-xs text-muted underline hover:text-gold-dark">Clear all</button>}
              </div>
              <label className="flex items-center gap-2 text-xs text-muted">
                Sort
                <Select value={values.sort || 'newest'} onChange={(e) => updateParam('sort', e.target.value === 'newest' ? '' : e.target.value, { keepPage: true })} className="py-2 text-xs">
                  {SORTS.map((sort) => <option key={sort.value} value={sort.value}>{sort.label}</option>)}
                </Select>
              </label>
            </div>

            {error && <EmptyState title="We couldn't load the collection" description={error} action={<Button onClick={() => setSearchParams(new URLSearchParams(queryString))}>Try again</Button>} />}
            {loading && !error && (
              <div className="grid grid-cols-2 gap-x-5 gap-y-10 xl:grid-cols-3">
                {[0, 1, 2, 3, 4, 5].map((i) => <div key={i}><Skeleton className="aspect-[4/5] w-full" /><Skeleton className="mt-5 h-5 w-2/3" /><Skeleton className="mt-3 h-4 w-1/3" /></div>)}
              </div>
            )}
            {!loading && !error && !products.length && (
              <EmptyState icon={Search} title="No pieces found" description="Try adjusting your filters or searching for something else. Our concierge can help you find the right piece." action={<div className="flex flex-wrap justify-center gap-3"><Button variant="outline" onClick={() => { dispatch(clearFilters()); setSearchParams(new URLSearchParams()); }}>Clear filters</Button><Link to="/contact" className="btn-primary">Ask a concierge</Link></div>} />
            )}
            {!loading && !error && products.length > 0 && (
              <>
                <div className={view === 'grid' ? 'grid grid-cols-2 gap-x-5 gap-y-10 xl:grid-cols-3' : 'mx-auto grid max-w-2xl gap-8'}>
                  {products.map((product) => <ProductCard key={product._id} product={product} onQuickView={setQuickView} />)}
                </div>
                {meta.totalPages > 1 && (
                  <div className="mt-8 flex flex-col items-center gap-3">
                    <Pagination page={meta.page || page} totalPages={meta.totalPages} onChange={(p) => { updateParam('page', p, { keepPage: true }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
                    <p className="text-xs text-muted">Page {meta.page || page} of {meta.totalPages}</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <Drawer open={filterDrawerOpen} onClose={() => dispatch(setFilterDrawer(false))} title="Filters" side="left">
        {filterPanel('mobile')}
        <Button className="mt-8 w-full" onClick={() => dispatch(setFilterDrawer(false))}>Show {products.length} {products.length === 1 ? 'piece' : 'pieces'}</Button>
      </Drawer>
      {quickView && <QuickView product={quickView} onClose={() => setQuickView(null)} />}
    </>
  );
}

function categoriesLabel(slug, nav) {
  const all = flattenCategories(nav?.menu);
  return all.find((c) => c.slug === slug)?.name || slug;
}
