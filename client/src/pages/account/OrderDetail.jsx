import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Package, Truck } from 'lucide-react';
import { userApi } from '../../api/endpoints.js';
import { toast } from '../../store/uiSlice.js';
import { useDispatch } from 'react-redux';
import { errorMessage, formatMoney } from '../../utils/format.js';
import {
  Badge, Breadcrumbs, Button, EmptyState, Field, Select, Skeleton, Textarea,
} from '../../components/ui.jsx';

const REASONS = ['damaged', 'wrong-item', 'size-issue', 'not-as-described', 'other'];

export default function OrderDetail() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [returnData, setReturnData] = useState({ reason: 'damaged', details: '' });

  useEffect(() => {
    let active = true;
    userApi.order(id).then((res) => { if (active) { setOrder(res?.data || res); setLoading(false); } }).catch((e) => { if (active) { setError(errorMessage(e)); setLoading(false); } });
    return () => { active = false; };
  }, [id]);

  const cancel = async () => {
    setBusy(true);
    try {
      const res = await userApi.cancelOrder(id);
      setOrder(res?.data || res || { ...order, status: 'cancelled' });
      dispatch(toast({ message: 'Order cancelled. Any reserved stock has been released.' }));
    } catch (e) { dispatch(toast({ type: 'error', message: errorMessage(e) })); }
    finally { setBusy(false); }
  };

  const requestReturn = async (e) => {
    e.preventDefault();
    if (returnData.details.trim().length < 10) { dispatch(toast({ type: 'error', message: 'Please describe the issue in at least 10 characters.' })); return; }
    setBusy(true);
    try {
      await userApi.returnOrder(id, { reason: returnData.reason, details: returnData.details.trim() });
      dispatch(toast({ message: 'Return request submitted. Our team will review it shortly.' }));
      const res = await userApi.order(id);
      setOrder(res?.data || res);
      setReturnData({ reason: 'damaged', details: '' });
    } catch (err) { dispatch(toast({ type: 'error', message: errorMessage(err) })); }
    finally { setBusy(false); }
  };

  if (loading) return <div className="space-y-5"><Skeleton className="h-12 w-64" /><Skeleton className="h-64 w-full" /></div>;
  if (error || !order) return <EmptyState title="Order not found" description={error} action={<Link to="/account/orders" className="btn-outline">All orders</Link>} />;

  const canCancel = ['pending', 'confirmed'].includes(order.status);
  const canReturn = ['delivered', 'shipped', 'confirmed'].includes(order.status);

  return (
    <div>
      <Breadcrumbs items={[{ label: 'Orders', to: '/account/orders' }, { label: order.orderNumber }]} />
      <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div><p className="eyebrow mb-2">Order details</p><h2 className="text-3xl">{order.orderNumber}</h2><p className="mt-2 text-xs text-muted">Placed {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '—'}</p></div>
        <div className="flex items-center gap-2"><Badge tone={order.status === 'delivered' ? 'green' : order.status === 'cancelled' ? 'dark' : 'gold'}>{order.status?.replace(/-/g, ' ')}</Badge><Badge tone="light">Payment {order.paymentStatus}</Badge></div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-8">
          <section className="surface p-6">
            <p className="eyebrow mb-5">Your pieces</p>
            <div className="divide-y divide-line">
              {(order.items || []).map((item, i) => (
                <div key={item._id || i} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                  <div className="h-20 w-16 shrink-0 bg-ivory">{item.image && <img src={item.image} alt="" className="h-full w-full object-cover" />}</div>
                  <div className="flex-1"><p className="font-display text-lg">{item.title}</p><p className="text-xs text-muted">Qty {item.quantity} · SKU {item.sku}</p></div>
                  <span className="text-sm">{formatMoney(item.lineTotalMinor, order.currency)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="surface p-6">
            <p className="eyebrow mb-5">Progress</p>
            <ul className="space-y-4">
              {(order.timeline || []).map((entry, i) => (
                <li key={`${entry.status}-${i}`} className="flex flex-wrap gap-3 text-sm">
                  <span className="capitalize">{entry.status?.replace(/-/g, ' ')}</span>
                  {entry.note && <span className="text-muted">— {entry.note}</span>}
                  <span className="ml-auto text-xs text-muted">{entry.at ? new Date(entry.at).toLocaleString() : ''}</span>
                </li>
              ))}
            </ul>
          </section>

          {order.tracking && <section className="surface flex items-center gap-4 p-6"><Truck className="h-5 w-5 text-gold" /><div><p className="text-sm">{order.tracking.provider || 'Carrier'} · {order.tracking.awb || 'Tracking available'}</p>{order.tracking.url && <a href={order.tracking.url} target="_blank" rel="noreferrer" className="text-xs text-gold-dark underline">Track parcel</a>}</div></section>}

          {canReturn && (
            <section className="surface p-6">
              <p className="eyebrow mb-3">Request a return</p>
              <p className="mb-5 text-xs leading-6 text-muted">Tell us what happened. Personalised pieces can only be returned if damaged or incorrect.</p>
              <form onSubmit={requestReturn} className="space-y-5">
                <Field label="Reason" required><Select value={returnData.reason} onChange={(e) => setReturnData((r) => ({ ...r, reason: e.target.value }))}>{REASONS.map((reason) => <option key={reason} value={reason}>{reason.replace(/-/g, ' ')}</option>)}</Select></Field>
                <Field label="Details" required><Textarea rows={4} maxLength={1000} value={returnData.details} onChange={(e) => setReturnData((r) => ({ ...r, details: e.target.value }))} placeholder="Describe the issue" required /></Field>
                <Button type="submit" loading={busy} variant="outline">Submit return request</Button>
              </form>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="surface p-6">
            <p className="eyebrow mb-5">Totals</p>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatMoney(order.pricing?.subtotalMinor, order.currency)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Discount</span><span>− {formatMoney(order.pricing?.discountMinor, order.currency)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Shipping</span><span>{formatMoney(order.pricing?.shippingMinor, order.currency)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Tax</span><span>{formatMoney(order.pricing?.taxMinor, order.currency)}</span></div>
              <div className="flex justify-between border-t border-line pt-4 font-medium"><span>Total</span><span>{formatMoney(order.pricing?.totalMinor, order.currency)}</span></div>
            </div>
          </section>
          <section className="surface p-6">
            <p className="eyebrow mb-3">Delivery address</p>
            <p className="text-sm leading-7 text-muted">{order.shippingAddress?.line1}<br />{order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.postalCode}<br />{order.shippingAddress?.phone}</p>
          </section>
          {canCancel && <Button variant="outline" onClick={cancel} loading={busy} className="w-full">Cancel order</Button>}
          <Link to="/account/orders" className="inline-flex items-center gap-2 text-xs text-muted hover:text-gold-dark"><ArrowLeft className="h-4 w-4" /> All orders</Link>
          <Link to="/contact" className="flex items-center gap-2 text-xs text-muted hover:text-gold-dark"><Package className="h-4 w-4" /> Need help? Contact concierge</Link>
        </aside>
      </div>
    </div>
  );
}
