import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowRight, ChevronDown, Heart, Instagram, Menu, MessageCircle, Search,
  ShoppingBag, Sparkles, UserRound, X, Facebook, Youtube,
} from 'lucide-react';
import { catalogApi } from '../api/endpoints.js';
import { closeCartDrawer, fetchCart, openCartDrawer, removeCartItem, updateCartItem } from '../store/cartSlice.js';
import { loadNavigation, loadPublicSettings, setSearchOpen } from '../store/catalogSlice.js';
import { setMobileMenu } from '../store/uiSlice.js';
import { cx, debounce, formatMoney } from '../utils/format.js';
import { Button, Drawer, Price, QuantityStepper, Spinner } from './ui.jsx';

function Logo({ compact = false }) {
  return (
    <Link to="/" className="group inline-flex items-center" aria-label="Devartsnjewels home">
      <img
        src="/logo.png"
        alt="Devarts N Jewels"
        className={cx('w-auto object-contain transition duration-300 group-hover:opacity-90', compact ? 'h-9 sm:h-10' : 'h-11 sm:h-14')}
        decoding="async"
      />
    </Link>
  );
}

function AnnouncementBar() {
  const settings = useSelector((s) => s.catalog.settings);
  if (!settings?.announcement) return null;
  return (
    <div className="bg-ink px-4 py-2.5 text-center text-[10px] uppercase tracking-[0.2em] text-white/90">
      {settings.announcement}
    </div>
  );
}

function MegaMenu({ item }) {
  return (
    <div className="absolute inset-x-0 top-full z-50 border-t border-line bg-white shadow-float">
      <div className="container-aurelia grid gap-10 py-10 lg:grid-cols-[minmax(0,280px)_1fr]">
        <div className="min-w-0 lg:border-r lg:border-line lg:pr-10">
          <p className="eyebrow mb-4">Explore {item.name}</p>
          <h3 className="text-2xl leading-tight text-ink">{item.description || `Discover our ${item.name.toLowerCase()} edit.`}</h3>
          <Link to={`/c/${item.slug}`} className="mt-6 inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-gold-dark transition-all hover:gap-3">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid min-w-0 grid-cols-2 gap-x-8 gap-y-7 md:grid-cols-3 xl:grid-cols-4">
          {item.children.map((child) => (
            <div key={child._id} className="min-w-0">
              <Link to={`/c/${child.slug}`} className="block break-words font-display text-lg leading-snug text-ink hover:text-gold-dark">{child.name}</Link>
              <ul className="mt-3 space-y-2">
                {child.children?.map((grandchild) => (
                  <li key={grandchild._id}>
                    <Link to={`/c/${grandchild.slug}`} className="block break-words text-sm leading-6 text-muted hover:text-gold-dark">{grandchild.name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StonesMenu({ gemstones }) {
  return (
    <div className="absolute inset-x-0 top-full z-50 border-t border-line bg-white shadow-float">
      <div className="container-aurelia grid gap-10 py-10 lg:grid-cols-[minmax(0,280px)_1fr]">
        <div className="min-w-0 lg:border-r lg:border-line lg:pr-10">
          <p className="eyebrow mb-4">Explore Stones</p>
          <h3 className="text-2xl leading-tight text-ink">Find the stone that speaks to you.</h3>
          <p className="mt-3 text-sm leading-7 text-muted">From timeless diamonds to vivid coloured gems, discover pieces by the stone at their heart.</p>
          <Link to="/shop" className="mt-6 inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-gold-dark transition-all hover:gap-3">
            Shop all jewellery <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid min-w-0 grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
          {(gemstones || []).map((gem) => (
            <Link key={gem._id || gem.slug} to={`/shop?gemstone=${encodeURIComponent(gem.slug)}`} className="group block">
              <div className="aspect-square overflow-hidden bg-ivory">
                {gem.image ? (
                  <img src={gem.image} alt={gem.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                ) : (
                  <div className="grid h-full place-items-center" style={{ backgroundColor: gem.colorHex || '#E8DCC7' }}>
                    <span className="h-10 w-10 rounded-full border border-white/50 bg-white/20" />
                  </div>
                )}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <span className="h-3 w-3 shrink-0 rounded-full border border-line" style={{ backgroundColor: gem.colorHex || gem.color || '#D8BD8A' }} />
                <span className="font-display text-lg leading-tight group-hover:text-gold-dark">{gem.name}</span>
              </div>
              <p className="mt-1 pl-5 text-[11px] text-muted">{gem.birthMonth ? `${gem.birthMonth} birthstone` : (gem.type || 'Fine stone')}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function DesktopNav({ nav }) {
  const items = nav?.menu || [];
  const gemstones = nav?.gemstones || [];
  const [activeId, setActiveId] = useState(null);
  const artWork = items.find((item) => item.slug === 'chitrkari');
  const rest = items.filter((item) => item.slug !== 'chitrkari').slice(0, 6);
  const ordered = [...(artWork ? [artWork] : []), ...rest];
  const activeItem = ordered.find((item) => item._id === activeId && item.children?.length);
  const stonesOpen = activeId === 'stones';
  const activate = (item) => setActiveId(item.children?.length ? item._id : null);

  return (
    <div
      onMouseLeave={() => setActiveId(null)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setActiveId(null); }}
      onKeyDown={(e) => { if (e.key === 'Escape') setActiveId(null); }}
    >
      <nav className="hidden items-center justify-center gap-7 xl:flex" aria-label="Main navigation">
        <div className="py-7" onMouseEnter={() => setActiveId('stones')}>
          <button
            type="button"
            onFocus={() => setActiveId('stones')}
            aria-haspopup="true"
            aria-expanded={stonesOpen}
            className={cx('flex items-center gap-1 text-[12px] font-medium uppercase tracking-[0.12em] transition hover:text-gold-dark', stonesOpen && 'text-gold-dark')}
          >
            Stones <ChevronDown className={cx('h-3 w-3 transition-transform', stonesOpen && 'rotate-180')} />
          </button>
        </div>
        {ordered.map((item) => (
          <div key={item._id} className="py-7" onMouseEnter={() => activate(item)}>
            <NavLink
              to={`/c/${item.slug}`}
              onFocus={() => activate(item)}
              aria-haspopup={item.children?.length ? 'true' : undefined}
              aria-expanded={item.children?.length ? activeId === item._id : undefined}
              className={({ isActive }) => cx('flex items-center gap-1 text-[12px] font-medium uppercase tracking-[0.12em] transition hover:text-gold-dark', isActive && 'text-gold-dark')}
            >
              {item.name}{item.children?.length > 0 && <ChevronDown className={cx('h-3 w-3 transition-transform', activeId === item._id && 'rotate-180')} />}
            </NavLink>
          </div>
        ))}
        <NavLink to="/shop" onFocus={() => setActiveId(null)} className="text-[12px] font-medium uppercase tracking-[0.12em] transition hover:text-gold-dark">All Jewellery</NavLink>
      </nav>
      {activeItem && <MegaMenu item={activeItem} />}
      {stonesOpen && gemstones.length > 0 && <StonesMenu gemstones={gemstones} />}
    </div>
  );
}

function SearchOverlay() {
  const dispatch = useDispatch();
  const open = useSelector((s) => s.catalog.searchOpen);
  const [term, setTerm] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const inputRef = useRef(null);

  useEffect(() => { if (open) setTimeout(() => inputRef.current?.focus(), 50); }, [open]);

  const search = useMemo(() => debounce(async (value) => {
    if (!value.trim()) { setResults(null); return; }
    setLoading(true);
    try { setResults(await catalogApi.suggest(value)); }
    catch { setResults({ products: [], categories: [] }); }
    finally { setLoading(false); }
  }, 300), []);

  useEffect(() => () => search.cancel(), [search]);

  if (!open) return null;
  const submit = (e) => {
    e.preventDefault();
    dispatch(setSearchOpen(false));
    navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-ink/40 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && dispatch(setSearchOpen(false))}>
      <div className="bg-white shadow-float" role="dialog" aria-modal="true" aria-label="Search">
        <div className="container-aurelia flex items-center gap-4 py-6">
          <form onSubmit={submit} className="flex flex-1 items-center gap-4 border-b border-ink pb-3">
            <Search className="h-5 w-5 text-gold" />
            <input ref={inputRef} value={term} onChange={(e) => { setTerm(e.target.value); search(e.target.value); }} placeholder="Search rings, gemstones, collections…" className="w-full bg-transparent font-display text-2xl placeholder:text-muted/60" aria-label="Search products" />
            <button type="button" onClick={() => dispatch(setSearchOpen(false))} aria-label="Close search"><X className="h-5 w-5 text-muted" /></button>
          </form>
        </div>
        <div className="container-aurelia max-h-[60vh] overflow-y-auto pb-10">
          {loading && <div className="py-10 text-center"><Spinner /></div>}
          {!loading && results && (
            <div className="grid gap-8 md:grid-cols-2">
              <div>
                <p className="eyebrow mb-4">Products</p>
                {results.products?.length ? results.products.map((p) => (
                  <button key={p._id} onClick={() => { dispatch(setSearchOpen(false)); navigate(`/p/${p.slug}`); }} className="flex w-full items-center gap-4 border-b border-line py-3 text-left hover:text-gold-dark">
                    <img src={p.images?.[0]?.url} alt="" className="h-14 w-14 object-cover" loading="lazy" />
                    <span className="flex-1"><span className="block font-display text-lg">{p.title}</span><span className="text-xs text-muted">{formatMoney(p.basePriceMinor)}</span></span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )) : <p className="text-sm text-muted">No products matched “{term}”.</p>}
              </div>
              <div>
                <p className="eyebrow mb-4">Categories</p>
                {results.categories?.map((c) => (
                  <button key={c._id} onClick={() => { dispatch(setSearchOpen(false)); navigate(`/c/${c.slug}`); }} className="block w-full border-b border-line py-3 text-left font-display text-lg hover:text-gold-dark">{c.name}</button>
                ))}
              </div>
            </div>
          )}
          {!loading && !results && <p className="py-8 text-center text-sm text-muted">Start typing to discover pieces from the atelier.</p>}
        </div>
      </div>
    </div>
  );
}

function CartDrawer() {
  const dispatch = useDispatch();
  const cart = useSelector((s) => s.cart);
  const open = cart.drawerOpen;
  const navigate = useNavigate();

  return (
    <Drawer open={open} onClose={() => dispatch(closeCartDrawer())} title={`Your bag (${cart.itemCount})`}>
      {cart.items?.length === 0 ? (
        <div className="py-16 text-center">
          <ShoppingBag className="mx-auto mb-5 h-10 w-10 text-gold" strokeWidth={1.2} />
          <p className="font-display text-2xl">Your bag is empty</p>
          <p className="mt-2 text-sm text-muted">Discover something made for you.</p>
          <Button className="mt-7" onClick={() => { dispatch(closeCartDrawer()); navigate('/shop'); }}>Explore jewellery</Button>
        </div>
      ) : (
        <>
          <div className="divide-y divide-line">
            {cart.items.map((item) => (
              <div key={item._id} className="flex gap-4 py-5">
                <Link to={`/p/${item.slug}`} onClick={() => dispatch(closeCartDrawer())} className="h-24 w-20 shrink-0 bg-ivory">
                  <img src={item.image} alt={item.title} className="h-full w-full object-cover" loading="lazy" />
                </Link>
                <div className="flex-1">
                  <div className="flex justify-between gap-2">
                    <Link to={`/p/${item.slug}`} className="font-display text-lg leading-tight hover:text-gold-dark">{item.title}</Link>
                    <button aria-label="Remove item" onClick={() => dispatch(removeCartItem(item._id))} className="text-muted hover:text-red-600"><X className="h-4 w-4" /></button>
                  </div>
                  <p className="mt-1 text-[11px] text-muted">{Object.values(item.attributes || {}).join(' · ')}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <QuantityStepper value={item.quantity} onChange={(q) => dispatch(updateCartItem({ id: item._id, quantity: q }))} />
                    <span className="text-sm font-medium">{formatMoney(item.unitPriceMinor * item.quantity)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 space-y-2 border-t border-line pt-5 text-sm">
            <div className="flex justify-between text-muted"><span>Subtotal</span><span>{formatMoney(cart.pricing?.subtotalMinor)}</span></div>
            <div className="flex justify-between text-muted"><span>Shipping</span><span>{cart.pricing?.shippingMinor ? formatMoney(cart.pricing.shippingMinor) : 'Complimentary'}</span></div>
            <div className="flex justify-between border-t border-line pt-3 text-base font-medium"><span>Total</span><Price minor={cart.pricing?.totalMinor} currency={cart.pricing?.currency} /></div>
          </div>
          <Button className="mt-6 w-full" onClick={() => { dispatch(closeCartDrawer()); navigate('/checkout'); }}>Secure checkout</Button>
          <button onClick={() => { dispatch(closeCartDrawer()); navigate('/cart'); }} className="mt-4 w-full text-center text-xs uppercase tracking-[0.16em] text-muted hover:text-gold-dark">View full bag</button>
        </>
      )}
    </Drawer>
  );
}

function MobileMenu({ nav, open, onClose }) {
  const [expanded, setExpanded] = useState(null);
  const gemstones = nav?.gemstones || [];
  const items = nav?.menu || [];
  const artWork = items.find((item) => item.slug === 'chitrkari');
  const rest = items.filter((item) => item.slug !== 'chitrkari');
  const ordered = [...(artWork ? [artWork] : []), ...rest];
  return (
    <Drawer open={open} onClose={onClose} title="Menu" side="left">
      <nav className="divide-y divide-line" aria-label="Mobile navigation">
        <div className="py-1">
          <div className="flex items-center justify-between">
            <Link to="/shop" onClick={onClose} className="min-w-0 break-words py-4 font-display text-xl">Stones</Link>
            <button onClick={() => setExpanded(expanded === 'stones' ? null : 'stones')} aria-label="Expand Stones" className="p-3"><ChevronDown className={cx('h-4 w-4 transition-transform', expanded === 'stones' && 'rotate-180')} /></button>
          </div>
          {expanded === 'stones' && (
            <div className="grid grid-cols-2 gap-3 pb-5 pl-2">
              {gemstones.map((gem) => (
                <Link key={gem._id || gem.slug} to={`/shop?gemstone=${encodeURIComponent(gem.slug)}`} onClick={onClose} className="flex items-center gap-3 text-sm text-muted hover:text-gold-dark">
                  <span className="h-8 w-8 shrink-0 overflow-hidden rounded-full border border-line bg-ivory">
                    {gem.image ? <img src={gem.image} alt="" className="h-full w-full object-cover" loading="lazy" /> : <span className="block h-full w-full" style={{ backgroundColor: gem.colorHex || '#D8BD8A' }} />}
                  </span>
                  <span>{gem.name}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
        {ordered.map((item) => (
          <div key={item._id} className="py-1">
            <div className="flex items-center justify-between">
              <Link to={`/c/${item.slug}`} onClick={onClose} className="min-w-0 break-words py-4 font-display text-xl">{item.name}</Link>
              <button onClick={() => setExpanded(expanded === item._id ? null : item._id)} aria-label={`Expand ${item.name}`} className="p-3"><ChevronDown className={cx('h-4 w-4 transition-transform', expanded === item._id && 'rotate-180')} /></button>
            </div>
            {expanded === item._id && (
              <div className="space-y-3 pb-5 pl-4">
                {item.children?.map((child) => (
                  <div key={child._id}>
                    <Link to={`/c/${child.slug}`} onClick={onClose} className="block break-words text-sm font-medium">{child.name}</Link>
                    <div className="mt-2 space-y-2 pl-3">
                      {child.children?.map((g) => <Link key={g._id} to={`/c/${g.slug}`} onClick={onClose} className="block text-sm text-muted">{g.name}</Link>)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
        <Link to="/shop" onClick={onClose} className="block py-4 font-display text-xl">All Jewellery</Link>
        <div className="flex gap-6 pt-6 text-xs uppercase tracking-[0.14em]">
          <Link to="/about" onClick={onClose}>Our Story</Link>
          <Link to="/contact" onClick={onClose}>Contact</Link>
          <Link to="/faq" onClick={onClose}>FAQ</Link>
        </div>
      </nav>
    </Drawer>
  );
}

function WhatsAppFloat() {
  const settings = useSelector((s) => s.catalog.settings);
  if (!settings?.whatsappNumber) return null;
  return (
    <a href={`https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent('Hello Devartsnjewels, I would like help choosing a piece.')}`} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp" className="fixed bottom-6 left-6 z-40 grid h-12 w-12 place-items-center rounded-full bg-forest text-white shadow-float transition hover:scale-105">
      <MessageCircle className="h-5 w-5" />
    </a>
  );
}

function Footer() {
  const nav = useSelector((s) => s.catalog.nav);
  const settings = useSelector((s) => s.catalog.settings);
  return (
    <footer className="mt-24 border-t border-line bg-white">
      <div className="container-aurelia grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo />
          <p className="mt-6 max-w-sm text-sm leading-7 text-muted">Fine jewellery, made personal. Each Devartsnjewels piece is hand-finished in our atelier and made to become part of your story.</p>
          <div className="mt-6 flex gap-4 text-muted">
            <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram"><Instagram className="h-5 w-5 hover:text-gold-dark" /></a>
            <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook"><Facebook className="h-5 w-5 hover:text-gold-dark" /></a>
            <a href="https://youtube.com" target="_blank" rel="noreferrer" aria-label="YouTube"><Youtube className="h-5 w-5 hover:text-gold-dark" /></a>
          </div>
        </div>
        <div>
          <p className="eyebrow mb-5">Shop</p>
          <ul className="space-y-3 text-sm text-muted">
            {nav?.menu?.slice(0, 6).map((item) => <li key={item._id}><Link className="hover:text-gold-dark" to={`/c/${item.slug}`}>{item.name}</Link></li>)}
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-5">Discover</p>
          <ul className="space-y-3 text-sm text-muted">
            <li><Link className="hover:text-gold-dark" to="/about">Our story</Link></li>
            <li><Link className="hover:text-gold-dark" to="/contact">Contact us</Link></li>
            <li><Link className="hover:text-gold-dark" to="/faq">FAQs</Link></li>
            <li><Link className="hover:text-gold-dark" to="/shipping">Shipping & delivery</Link></li>
            <li><Link className="hover:text-gold-dark" to="/returns-policy">Returns & refunds</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-5">Concierge</p>
          <p className="text-sm leading-7 text-muted">Monday – Saturday, 10am – 7pm IST</p>
          <a href={`mailto:concierge@devartsnjewels.example`} className="mt-3 block text-sm text-gold-dark hover:underline">concierge@devartsnjewels.example</a>
          {settings?.whatsappNumber && <a href={`https://wa.me/${settings.whatsappNumber}`} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-2 text-sm text-gold-dark hover:underline"><MessageCircle className="h-4 w-4" /> Chat with us</a>}
        </div>
      </div>
      <div className="border-t border-line py-6">
        <div className="container-aurelia flex flex-col items-center justify-between gap-3 text-[11px] text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} Devartsnjewels. Crafted with care.</p>
          <div className="flex gap-6"><Link to="/privacy" className="hover:text-gold-dark">Privacy</Link><Link to="/terms" className="hover:text-gold-dark">Terms</Link><Link to="/admin" className="hover:text-gold-dark">Admin</Link></div>
        </div>
      </div>
    </footer>
  );
}

export function Layout({ children = <Outlet /> }) {
  const dispatch = useDispatch();
  const nav = useSelector((s) => s.catalog.nav);
  const user = useSelector((s) => s.auth.user);
  const itemCount = useSelector((s) => s.cart.itemCount);
  const wishlistCount = useSelector((s) => s.wishlist.items.length);
  const mobileOpen = useSelector((s) => s.ui.mobileMenuOpen);

  useEffect(() => { dispatch(loadNavigation()); dispatch(loadPublicSettings()); dispatch(fetchCart()); }, [dispatch]);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[120] focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <AnnouncementBar />
      <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
        <div className="container-aurelia">
          <div className="grid h-[72px] grid-cols-[1fr_auto_1fr] items-center gap-4">
            <div className="flex items-center gap-3">
              <button onClick={() => dispatch(setMobileMenu(true))} aria-label="Open menu" className="xl:hidden"><Menu className="h-5 w-5" /></button>
              <Link to="/shop" className="hidden text-[11px] uppercase tracking-[0.14em] text-muted hover:text-gold-dark lg:block">Shop</Link>
            </div>
            <Logo />
            <div className="flex items-center justify-end gap-1 sm:gap-3">
              <button onClick={() => dispatch(setSearchOpen(true))} aria-label="Search" className="p-2 hover:text-gold-dark"><Search className="h-5 w-5" /></button>
              <Link to={user ? '/account' : '/login'} aria-label={user ? 'Account' : 'Sign in'} className="p-2 hover:text-gold-dark"><UserRound className="h-5 w-5" /></Link>
              <Link to="/account/wishlist" aria-label="Wishlist" className="relative p-2 hover:text-gold-dark"><Heart className="h-5 w-5" />{wishlistCount > 0 && <span className="absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[9px] text-white">{wishlistCount}</span>}</Link>
              <button onClick={() => dispatch(openCartDrawer())} aria-label={`Shopping bag with ${itemCount} items`} className="relative p-2 hover:text-gold-dark">
                <ShoppingBag className="h-5 w-5" />{itemCount > 0 && <span className="absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[9px] text-white">{itemCount}</span>}
              </button>
            </div>
          </div>
          <DesktopNav nav={nav} />
        </div>
      </header>

      <main id="main" className="flex-1">{children}</main>

      <div className="border-t border-line bg-ivory">
        <div className="container-aurelia grid gap-6 py-8 sm:grid-cols-3">
          {[
            [Sparkles, 'Hand-finished in small batches', 'Every detail inspected by a master craftsperson'],
            [ShoppingBag, 'Insured worldwide delivery', 'Discreet packaging and tracking at every step'],
            [MessageCircle, 'Personal jewellery concierge', 'Guidance on stones, settings and gifting'],
          ].map(([Icon, title, text]) => (
            <div key={title} className="flex items-start gap-4">
              <Icon className="mt-1 h-5 w-5 shrink-0 text-gold" strokeWidth={1.3} />
              <div><p className="text-sm font-medium">{title}</p><p className="mt-1 text-xs leading-5 text-muted">{text}</p></div>
            </div>
          ))}
        </div>
      </div>
      <Footer />
      <SearchOverlay />
      <CartDrawer />
      <MobileMenu nav={nav} open={mobileOpen} onClose={() => dispatch(setMobileMenu(false))} />
      <WhatsAppFloat />
    </div>
  );
}
