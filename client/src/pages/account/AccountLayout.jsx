import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Heart, LayoutDashboard, LogOut, MapPin, Package, RotateCcw, Star,
} from 'lucide-react';
import { logoutUser } from '../../store/authSlice.js';
import { toast } from '../../store/uiSlice.js';
import { cx } from '../../utils/format.js';
import { SEO } from '../../components/SEO.jsx';

const NAV = [
  { to: '/account', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/account/orders', label: 'Orders', icon: Package },
  { to: '/account/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/account/addresses', label: 'Addresses', icon: MapPin },
  { to: '/account/returns', label: 'Returns', icon: RotateCcw },
  { to: '/account/reviews', label: 'Reviews', icon: Star },
];

export default function AccountLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);

  const logout = async () => {
    await dispatch(logoutUser());
    dispatch(toast({ message: 'You have signed out.' }));
    navigate('/');
  };

  return (
    <>
      <SEO title="My account" description="Manage your Devartsnjewels orders, addresses and wishlist." path="/account" noindex />
      <div className="container-aurelia py-10 sm:py-14">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-8">
          <div>
            <p className="eyebrow mb-2">Your space</p>
            <h1 className="text-4xl sm:text-5xl">Hello{user?.name ? `, ${user.name.split(' ')[0]}` : ''}</h1>
            <p className="mt-2 text-sm text-muted">{user?.email}</p>
          </div>
          <button type="button" onClick={logout} className="btn-outline"><LogOut className="h-4 w-4" /> Sign out</button>
        </div>

        <div className="mt-8 grid gap-10 lg:grid-cols-[220px_1fr]">
          <aside>
            <nav className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0" aria-label="Account navigation">
              {NAV.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) => cx('flex shrink-0 items-center gap-3 border bg-white px-4 py-3 text-sm transition', isActive ? 'border-gold text-gold-dark' : 'border-line hover:border-gold')}
                >
                  <Icon className="h-4 w-4 text-gold" /> {label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-6 hidden border border-line bg-white p-5 lg:block">
              <p className="label">Need assistance?</p>
              <p className="text-xs leading-6 text-muted">Our concierge can help with orders, gemstones and returns.</p>
              <Link to="/contact" className="mt-3 inline-block text-xs text-gold-dark underline">Contact us</Link>
            </div>
          </aside>
          <div className="min-w-0"><Outlet /></div>
        </div>
      </div>
    </>
  );
}
