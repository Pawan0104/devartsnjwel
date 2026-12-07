import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle, ArrowUpRight, BarChart3, Package, ShoppingBag,
} from 'lucide-react';
import { adminApi } from '../api/endpoints.js';
import { errorMessage, formatMoney, truncate } from '../utils/format.js';
import {
  Badge, Button, EmptyState, Rating, Skeleton,
} from '../components/ui.jsx';
import { SEO } from '../components/SEO.jsx';

const QUICK_LINKS = [
  { to: '/admin/products', label: 'Products', description: 'Edit catalogue, imagery and pricing.', icon: Package },
  { to: '/admin/orders', label: 'Orders', description: 'Review orders and update fulfilment.', icon: ShoppingBag },
  { to: '/admin/reports', label: 'Reports', description: 'Study paid revenue by day or month.', icon: BarChart3 },
];

const statusTone = (status) => {
  if (['delivered', 'paid', 'captured', 'approved'].includes(status)) return 'green';
  if (['cancelled', 'returned', 'failed', 'refunded', 'rejected'].includes(status)) return 'dark';
  return 'gold';
};

const formatDate = (value) => (value ? new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    adminApi.dashboard().then((result) => {
      if (!active) return;
      setData(result || {});
      setLoading(false);
    }).catch((err) => {
      if (!active) return;
      setError(errorMessage(err));
      setLoading(false);
    });
    return () => { active = false; };
  }, [reloadKey]);

  if (loading) {
    return (
      <div>
        <SEO title="Dashboard" path="/admin" noindex />
        <div className="mb-8"><Skeleton className="h-4 w-32" /><Skeleton className="mt-4 h-12 w-72" /></div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
        <div className="mt-8 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <SEO title="Dashboard" path="/admin" noindex />
        <div className="surface">
          <EmptyState
            icon={AlertTriangle}
            title="Dashboard unavailable"
            description={error}
            action={<Button variant="outline" onClick={() => setReloadKey((key) => key + 1)}>Try again</Button>}
          />
        </div>
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentOrders = data?.recentOrders || [];
  const lowStock = data?.lowStock || [];
  const recentReviews = data?.recentReviews || [];

  const cards = [
    { label: 'Revenue this month', value: formatMoney(stats.revenueMinorThisMonth || 0), note: 'From paid orders' },
    { label: 'Paid orders', value: stats.paidOrdersThisMonth || 0, note: `${stats.totalOrders || 0} orders all time` },
    { label: 'Customers', value: stats.customers || 0, note: 'Registered customers' },
    { label: 'Active products', value: stats.activeProducts || 0, note: <Link to="/admin/products" className="text-gold-dark underline">Manage products</Link> },
    { label: 'Low stock', value: stats.lowStockCount || 0, note: <Link to="/admin/inventories" className="text-gold-dark underline">View inventory</Link> },
  ];

  return (
    <div>
      <SEO title="Dashboard" path="/admin" noindex />
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-7">
        <div>
          <p className="eyebrow mb-2">At a glance</p>
          <h1 className="text-3xl sm:text-4xl">Studio dashboard</h1>
          <p className="mt-2 text-sm text-muted">A live view of sales, stock and customer feedback.</p>
        </div>
        <Button variant="outline" onClick={() => setReloadKey((key) => key + 1)}>Refresh</Button>
      </div>

      <section aria-label="Key metrics" className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => (
          <article key={card.label} className="surface p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">{card.label}</p>
            <p className="mt-4 font-display text-3xl text-ink">{card.value}</p>
            <p className="mt-2 text-xs text-muted">{card.note}</p>
          </article>
        ))}
      </section>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <section className="surface overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-5">
            <div>
              <p className="eyebrow mb-1">Latest activity</p>
              <h2 className="text-xl">Recent orders</h2>
            </div>
            <Link to="/admin/orders" className="inline-flex items-center gap-1 text-xs text-gold-dark hover:underline">All orders <ArrowUpRight className="h-3.5 w-3.5" /></Link>
          </div>
          {recentOrders.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-ivory/60 text-[10px] uppercase tracking-[0.16em] text-muted">
                    <th className="px-6 py-3 font-semibold">Order</th>
                    <th className="px-6 py-3 font-semibold">Customer</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                    <th className="px-6 py-3 text-right font-semibold">Total</th>
                    <th className="px-6 py-3 font-semibold">Placed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {recentOrders.map((order) => (
                    <tr key={order._id || order.orderNumber} className="hover:bg-ivory/60">
                      <td className="px-6 py-4 font-medium">{order.orderNumber || '—'}</td>
                      <td className="px-6 py-4 text-muted">{truncate(order.userId?.name || order.guestEmail || order.userId || 'Guest', 32)}</td>
                      <td className="px-6 py-4"><Badge tone={statusTone(order.status)}>{String(order.status || 'pending').replace(/-/g, ' ')}</Badge></td>
                      <td className="px-6 py-4 text-right">{formatMoney(order.pricing?.totalMinor || 0, order.currency)}</td>
                      <td className="px-6 py-4 text-xs text-muted">{formatDate(order.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={ShoppingBag} title="No orders yet" description="New orders will appear here as soon as customers check out." />
          )}
        </section>

        <div className="space-y-6">
          <section className="surface p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow mb-1">Stock watch</p>
                <h2 className="text-xl">Low stock</h2>
              </div>
              <Link to="/admin/inventories" className="text-xs text-gold-dark hover:underline">Inventory</Link>
            </div>
            {lowStock.length ? (
              <ul className="mt-5 divide-y divide-line">
                {lowStock.map((item) => (
                  <li key={item._id} className="flex items-center justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{item.variantId?.sku || (typeof item.variantId === 'string' ? item.variantId.slice(-8) : 'Variant')}</p>
                      <p className="text-xs text-muted">{item.warehouse || 'main'} · threshold {item.lowStockThreshold ?? 0}</p>
                    </div>
                    <Badge tone={item.quantity <= 0 ? 'dark' : 'gold'}>{item.quantity ?? 0} left</Badge>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-5 text-sm text-muted">Every tracked variant is above its threshold.</p>}
          </section>

          <section className="surface p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow mb-1">Awaiting moderation</p>
                <h2 className="text-xl">Pending reviews</h2>
              </div>
              <Link to="/admin/reviews" className="text-xs text-gold-dark hover:underline">Reviews</Link>
            </div>
            {recentReviews.length ? (
              <ul className="mt-5 divide-y divide-line">
                {recentReviews.map((review) => (
                  <li key={review._id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 flex-1 truncate text-sm">{truncate(review.title || review.body || 'Untitled review', 64)}</p>
                      <Rating value={review.rating || 0} size={12} />
                    </div>
                    <p className="mt-1 text-xs text-muted">{formatDate(review.createdAt)} · {review.productId || 'Product'}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-5 text-sm text-muted">No reviews are waiting for approval.</p>}
          </section>
        </div>
      </div>

      <section className="mt-10">
        <p className="eyebrow mb-4">Shortcuts</p>
        <div className="grid gap-4 sm:grid-cols-3">
          {QUICK_LINKS.map(({ to, label, description, icon: Icon }) => (
            <Link key={to} to={to} className="surface group flex items-start gap-4 p-5 transition hover:border-gold">
              <span className="grid h-10 w-10 shrink-0 place-items-center border border-line text-gold"><Icon className="h-5 w-5" strokeWidth={1.4} /></span>
              <span>
                <span className="flex items-center gap-2 text-sm font-medium">{label}<ArrowUpRight className="h-3.5 w-3.5 text-muted transition group-hover:text-gold-dark" /></span>
                <span className="mt-1 block text-xs leading-6 text-muted">{description}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
