import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package } from 'lucide-react';
import { userApi } from '../../api/endpoints.js';
import { errorMessage, formatMoney } from '../../utils/format.js';
import { Badge, EmptyState, Pagination, Skeleton } from '../../components/ui.jsx';

const toneFor = (status) => {
  if (['delivered'].includes(status)) return 'green';
  if (['cancelled', 'returned'].includes(status)) return 'dark';
  return 'gold';
};

export default function Orders() {
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState({ totalPages: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    userApi.orders({ page }).then((res) => {
      if (!active) return;
      setOrders(Array.isArray(res) ? res : []);
      setMeta(res?.meta || { totalPages: 0, total: 0 });
      setLoading(false);
    }).catch((e) => { if (active) { setError(errorMessage(e)); setLoading(false); } });
    return () => { active = false; };
  }, [page]);

  if (loading) return <div className="space-y-4"><Skeleton className="h-32 w-full" /><Skeleton className="h-32 w-full" /></div>;

  if (error) return <EmptyState title="Orders unavailable" description={error} />;

  if (!orders.length) return <EmptyState icon={Package} title="No orders yet" description="When you place an order, it will appear here with tracking and details." action={<Link to="/shop" className="btn-primary">Explore jewellery</Link>} />;

  return (
    <div>
      <p className="eyebrow mb-4">Order history</p>
      <div className="space-y-5">
        {orders.map((order) => (
          <article key={order._id} className="surface p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-muted">Order {order.orderNumber}</p>
                <p className="mt-1 text-xs text-muted">Placed {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '—'}</p>
              </div>
              <Badge tone={toneFor(order.status)}>{order.status?.replace(/-/g, ' ')}</Badge>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-line pt-5">
              <div className="flex -space-x-3">
                {(order.items || []).slice(0, 4).map((item, i) => <div key={item._id || i} className="h-14 w-12 overflow-hidden border-2 border-white bg-ivory">{item.image && <img src={item.image} alt="" className="h-full w-full object-cover" />}</div>)}
              </div>
              <p className="text-sm text-muted">{(order.items || []).length} {order.items?.length === 1 ? 'piece' : 'pieces'}</p>
              <p className="ml-auto text-sm font-medium">{formatMoney(order.pricing?.totalMinor, order.currency)}</p>
              <Link to={`/account/orders/${order._id}`} className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.14em] text-gold-dark hover:gap-3 transition-all">View details <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </article>
        ))}
      </div>
      {meta.totalPages > 1 && <Pagination page={page} totalPages={meta.totalPages} onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />}
    </div>
  );
}
