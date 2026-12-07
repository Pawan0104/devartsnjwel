import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowRight, Heart, MapPin, Package, RotateCcw, Star,
} from 'lucide-react';
import { userApi } from '../../api/endpoints.js';

const LINKS = [
  { to: '/account/orders', label: 'Orders', description: 'Track and revisit your purchases', icon: Package },
  { to: '/account/wishlist', label: 'Wishlist', description: 'The pieces you have saved', icon: Heart },
  { to: '/account/addresses', label: 'Addresses', description: 'Manage your delivery details', icon: MapPin },
  { to: '/account/returns', label: 'Returns', description: 'Follow return requests', icon: RotateCcw },
  { to: '/account/reviews', label: 'Reviews', description: 'Your notes on the pieces you own', icon: Star },
];

export default function Overview() {
  const user = useSelector((s) => s.auth.user);
  const [counts, setCounts] = useState({ orders: 0, wishlist: 0 });

  useEffect(() => {
    let active = true;
    Promise.allSettled([userApi.orders({ page: 1 }), userApi.wishlist()]).then(([orders, wishlist]) => {
      if (!active) return;
      setCounts({
        orders: orders.status === 'fulfilled' ? orders.value?.meta?.total || 0 : 0,
        wishlist: wishlist.status === 'fulfilled' && Array.isArray(wishlist.value) ? wishlist.value.length : 0,
      });
    });
    return () => { active = false; };
  }, []);

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="surface p-6"><p className="label">Account</p><p className="text-sm font-medium">{user?.name || 'Devartsnjewels client'}</p><p className="mt-1 text-xs text-muted">{user?.email}</p></div>
        <div className="surface p-6"><p className="label">Orders</p><p className="font-display text-3xl">{counts.orders}</p><Link to="/account/orders" className="mt-2 inline-block text-xs text-gold-dark underline">View all</Link></div>
        <div className="surface p-6"><p className="label">Wishlist</p><p className="font-display text-3xl">{counts.wishlist}</p><Link to="/account/wishlist" className="mt-2 inline-block text-xs text-gold-dark underline">View saved pieces</Link></div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {LINKS.map(({ to, label, description, icon: Icon }) => (
          <Link key={to} to={to} className="group surface flex items-start gap-5 p-6 transition hover:border-gold">
            <Icon className="h-6 w-6 shrink-0 text-gold" strokeWidth={1.3} />
            <span className="flex-1"><span className="block font-display text-xl">{label}</span><span className="mt-1 block text-xs leading-6 text-muted">{description}</span></span>
            <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-1" />
          </Link>
        ))}
      </div>
    </div>
  );
}
