import React, { useEffect, useRef, useState } from 'react';
import {
  Link, NavLink, Navigate, Outlet, useLocation, useNavigate,
} from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  AlertTriangle, BarChart3, ChevronDown, LayoutDashboard, LogOut, Menu,
  Search, Settings2,
} from 'lucide-react';
import { adminApi } from '../api/endpoints.js';
import { loadUser, logoutUser } from '../store/authSlice.js';
import { toast } from '../store/uiSlice.js';
import { cx } from '../utils/format.js';
import { Drawer, Spinner } from '../components/ui.jsx';
import { SEO } from '../components/SEO.jsx';
import { resourceGroups } from './resourceConfig.js';

const ADMIN_ROLES = ['admin', 'superadmin', 'staff'];

function NavLinkClasses({ isActive }) {
  return cx(
    'flex items-center gap-3 px-3 py-2.5 text-sm transition',
    isActive ? 'bg-white/10 text-white' : 'text-white/65 hover:bg-white/5 hover:text-white',
  );
}

function SidebarNav({ onNavigate, idPrefix = 'desktop' }) {
  const [filter, setFilter] = useState('');
  const filterId = `${idPrefix}-admin-nav-filter`;
  const query = filter.trim().toLowerCase();
  const groups = resourceGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !query || item.name.toLowerCase().includes(query) || item.key.includes(query)),
    }))
    .filter((group) => group.items.length > 0);
  const showSections = !query || groups.length > 0;

  return (
    <nav aria-label="Admin navigation" className="space-y-7">
      <div>
        <label className="sr-only" htmlFor={filterId}>Filter admin menu</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/40" />
          <input
            id={filterId}
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Filter menu"
            className="w-full border border-white/10 bg-white/5 py-2.5 pl-9 pr-3 text-xs text-white placeholder:text-white/35 focus:border-gold"
          />
        </div>
      </div>

      <div>
        <p className="px-3 pb-2 text-[9px] font-semibold uppercase tracking-[0.24em] text-gold-light/80">Overview</p>
        <div className="space-y-1">
          <NavLink to="/admin" end onClick={onNavigate} className={NavLinkClasses}><LayoutDashboard className="h-4 w-4 text-gold-light" /> Dashboard</NavLink>
          <NavLink to="/admin/reports" onClick={onNavigate} className={NavLinkClasses}><BarChart3 className="h-4 w-4 text-gold-light" /> Reports</NavLink>
          <NavLink to="/admin/settings" onClick={onNavigate} className={NavLinkClasses}><Settings2 className="h-4 w-4 text-gold-light" /> Settings</NavLink>
        </div>
      </div>

      {groups.map((group) => (
        <div key={group.label}>
          <p className="px-3 pb-2 text-[9px] font-semibold uppercase tracking-[0.24em] text-gold-light/80">{group.label}</p>
          <div className="space-y-1">
            {group.items.map(({ key, name, icon: Icon }) => (
              <NavLink key={key} to={`/admin/${key}`} onClick={onNavigate} className={NavLinkClasses}>
                {Icon ? <Icon className="h-4 w-4 text-gold-light/80" /> : <span className="w-4" />}
                <span className="truncate">{name}</span>
              </NavLink>
            ))}
          </div>
        </div>
      ))}

      {!showSections && <p className="px-3 text-xs text-white/50">No menu items match “{filter}”.</p>}
    </nav>
  );
}

export default function AdminLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((state) => state.auth.user);
  const status = useSelector((state) => state.auth.status);
  const token = localStorage.getItem('aurelia_token');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [storeName, setStoreName] = useState('Devartsnjewels');
  const menuRef = useRef(null);

  useEffect(() => {
    if (!user && token && status !== 'loading') dispatch(loadUser());
  }, [dispatch, token, user, status]);

  useEffect(() => {
    let active = true;
    adminApi.settings().then((settings) => {
      if (active && settings?.storeName) setStoreName(settings.storeName);
    }).catch(() => { /* header falls back to the brand name */ });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!userMenuOpen) return undefined;
    const onOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [userMenuOpen]);

  const signOut = async () => {
    setUserMenuOpen(false);
    await dispatch(logoutUser());
    dispatch(toast({ message: 'You have signed out of the studio.' }));
    navigate('/login', { replace: true });
  };

  if (token && !user) {
    return <div className="grid min-h-screen place-items-center bg-ivory"><Spinner /></div>;
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname, admin: true }} replace />;
  }
  if (!ADMIN_ROLES.includes(user.role)) {
    return (
      <div className="grid min-h-screen place-items-center bg-ivory px-5">
        <SEO title="Access denied" path="/admin" noindex />
        <div className="surface max-w-lg p-10 text-center shadow-card">
          <AlertTriangle className="mx-auto mb-6 h-10 w-10 text-gold" strokeWidth={1.3} />
          <p className="eyebrow mb-3">Private studio</p>
          <h1 className="text-3xl">This area is reserved for the atelier team.</h1>
          <p className="mt-4 text-sm leading-7 text-muted">Your account does not have permission to open the admin studio. Browse the collection instead, or contact the concierge if you believe this is a mistake.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/" className="btn-primary">Return home</Link>
            <Link to="/account" className="btn-outline">My account</Link>
          </div>
        </div>
      </div>
    );
  }

  const initials = String(user.name || user.email || 'A')
    .split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();

  return (
    <>
      <SEO title="Admin studio" description="Devartsnjewels administration." path={location.pathname} noindex />
      <div className="flex min-h-screen bg-ivory">
        <aside className="hidden w-[272px] shrink-0 flex-col bg-ink lg:flex" aria-label="Admin sidebar">
          <div className="border-b border-white/10 px-7 py-6">
            <Link to="/" className="inline-flex items-center" aria-label="Devartsnjewels home">
              <img src="/logo.png" alt="Devarts N Jewels" className="h-12 w-auto object-contain brightness-0 invert" decoding="async" />
            </Link>
            <p className="mt-2 text-[9px] font-semibold uppercase tracking-[0.34em] text-gold-light">Admin studio</p>
          </div>
          <div className="flex-1 overflow-y-auto px-3 py-6">
            <SidebarNav />
          </div>
          <div className="border-t border-white/10 px-7 py-5 text-[10px] uppercase tracking-[0.18em] text-white/35">Authorised team only</div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 border-b border-line bg-ivory/95 backdrop-blur">
            <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-12">
              <div className="flex min-w-0 items-center gap-3">
                <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Open admin menu" className="grid h-10 w-10 shrink-0 place-items-center border border-line bg-white text-ink lg:hidden">
                  <Menu className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <p className="eyebrow truncate">Admin console</p>
                  <p className="truncate text-sm font-medium">{storeName}</p>
                </div>
              </div>

              <div className="relative shrink-0" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((open) => !open)}
                  aria-haspopup="menu"
                  aria-expanded={userMenuOpen}
                  className="flex items-center gap-3 border border-line bg-white px-3 py-2 text-left transition hover:border-gold"
                >
                  <span className="grid h-8 w-8 place-items-center bg-ink text-[11px] font-semibold text-white">{initials}</span>
                  <span className="hidden sm:block">
                    <span className="block max-w-[140px] truncate text-xs font-medium">{user.name || 'Team member'}</span>
                    <span className="block max-w-[140px] truncate text-[10px] uppercase tracking-[0.12em] text-muted">{user.role}</span>
                  </span>
                  <ChevronDown className={cx('h-4 w-4 text-muted transition', userMenuOpen && 'rotate-180')} />
                </button>
                {userMenuOpen && (
                  <div role="menu" className="absolute right-0 top-full z-40 mt-2 w-64 border border-line bg-white p-2 shadow-float">
                    <div className="border-b border-line px-3 py-3">
                      <p className="truncate text-sm">{user.name || 'Team member'}</p>
                      <p className="mt-1 truncate text-xs text-muted">{user.email}</p>
                    </div>
                    <Link role="menuitem" to="/account" onClick={() => setUserMenuOpen(false)} className="block px-3 py-2.5 text-sm text-muted hover:bg-ivory hover:text-ink">My account</Link>
                    <button role="menuitem" type="button" onClick={signOut} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm text-muted hover:bg-ivory hover:text-ink">
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1440px] px-5 py-8 sm:px-8 lg:px-12 lg:py-10">
            <Outlet />
          </main>
        </div>
      </div>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Admin studio" side="left">
        <div className="-mt-2 bg-ink p-4">
          <div className="border-b border-white/10 pb-4">
            <img src="/logo.png" alt="Devarts N Jewels" className="h-10 w-auto object-contain brightness-0 invert" decoding="async" />
            <p className="mt-2 text-[9px] uppercase tracking-[0.3em] text-gold-light">Admin studio</p>
          </div>
          <div className="pt-5"><SidebarNav idPrefix="mobile" onNavigate={() => setDrawerOpen(false)} /></div>
        </div>
      </Drawer>
    </>
  );
}
