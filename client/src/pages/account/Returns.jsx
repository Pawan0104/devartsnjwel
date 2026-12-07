import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { userApi } from '../../api/endpoints.js';
import { errorMessage } from '../../utils/format.js';
import { Badge, EmptyState, Skeleton } from '../../components/ui.jsx';

export default function Returns() {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    userApi.myReturns().then((res) => {
      if (!active) return;
      setReturns(Array.isArray(res) ? res : []);
      setLoading(false);
    }).catch((e) => { if (active) { setError(errorMessage(e)); setLoading(false); } });
    return () => { active = false; };
  }, []);

  if (loading) return <div className="space-y-4"><Skeleton className="h-28 w-full" /><Skeleton className="h-28 w-full" /></div>;
  if (error) return <EmptyState title="Returns unavailable" description={error} />;
  if (!returns.length) return <EmptyState icon={RotateCcw} title="No return requests" description="If something isn't right with an order, open a return request from the order details page." action={<Link to="/account/orders" className="btn-primary">View orders</Link>} />;

  return (
    <div>
      <p className="eyebrow mb-6">Return requests</p>
      <div className="space-y-4">
        {returns.map((request) => (
          <article key={request._id} className="surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium">Order {request.orderId?.orderNumber || '—'}</p>
                <p className="mt-1 text-xs text-muted">Requested {request.createdAt ? new Date(request.createdAt).toLocaleDateString() : '—'} · Reason: {request.reason?.replace(/-/g, ' ')}</p>
              </div>
              <Badge tone={request.status === 'completed' ? 'green' : request.status === 'rejected' ? 'dark' : 'gold'}>{request.status}</Badge>
            </div>
            {request.details && <p className="mt-4 text-sm leading-7 text-muted">{request.details}</p>}
            <div className="mt-4 border-t border-line pt-4">
              {request.orderId?._id ? <Link to={`/account/orders/${request.orderId._id}`} className="text-xs text-gold-dark underline">View order</Link> : <Link to="/account/orders" className="text-xs text-gold-dark underline">All orders</Link>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
