import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  ArrowRight, Check, CircleCheck, Clock, MessageCircle, Package, Truck,
} from 'lucide-react';
import { userApi } from '../api/endpoints.js';
import { errorMessage, formatMoney } from '../utils/format.js';
import {
  Badge, Breadcrumbs, Button, EmptyState, Input, Skeleton,
} from '../components/ui.jsx';
import { SEO } from '../components/SEO.jsx';

const STEPS = ['created', 'confirmed', 'processing', 'shipped', 'delivered'];

function StatusBadge({ status }) {
  const tone = ['delivered', 'paid'].includes(status) ? 'green' : ['cancelled', 'return-requested', 'returned'].includes(status) ? 'dark' : 'gold';
  return <Badge tone={tone}>{status?.replace(/-/g, ' ')}</Badge>;
}

export default function OrderConfirmation() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useSelector((s) => s.auth.user);
  const settings = useSelector((s) => s.catalog.settings) || {};
  const emailParam = searchParams.get('email') || '';
  const [email, setEmail] = useState(emailParam);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { setEmail(emailParam); }, [emailParam]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const suffix = emailParam ? `?email=${encodeURIComponent(emailParam)}` : '';
    userApi.order(`${id}${suffix}`).then((res) => {
      if (!active) return;
      setOrder(res?.data || res || null);
      setLoading(false);
    }).catch((e) => { if (active) { setError(errorMessage(e)); setLoading(false); } });
    return () => { active = false; };
  }, [id, emailParam]);

  const submitEmail = (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Enter the email used at checkout.'); return; }
    const next = new URLSearchParams();
    next.set('email', email.trim());
    setSearchParams(next);
  };

  if (loading) {
    return <div className="container-aurelia space-y-5 py-16"><Skeleton className="h-10 w-72" /><Skeleton className="h-5 w-40" /><Skeleton className="h-64 w-full" /></div>;
  }

  if (error || !order) {
    return (
      <div className="container-aurelia py-16">
        <Breadcrumbs items={[{ label: 'Order' }]} />
        <EmptyState title="We couldn't open this order" description={error || 'Order not found.'} />
        {!user && (
          <form onSubmit={submitEmail} className="mx-auto mt-6 max-w-md">
            <label htmlFor="order-email" className="label">Email used at checkout</label>
            <div className="flex gap-2"><Input id="order-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" className="flex-1" /><Button type="submit">Look up order</Button></div>
          </form>
        )}
        <div className="mt-8 text-center"><Link to="/shop" className="btn-outline">Back to shop</Link></div>
      </div>
    );
  }

  const currentStep = STEPS.indexOf(order.status);
  const shareText = `My Devartsnjewels order ${order.orderNumber} is ${order.status}.`;
  const whatsapp = settings.whatsappNumber ? `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(shareText)}` : null;

  return (
    <>
      <SEO title={`Order ${order.orderNumber}`} description="Your Devartsnjewels order details." path={`/order/${order._id}`} noindex />
      <div className="container-aurelia py-10 sm:py-14">
        <Breadcrumbs items={[{ label: order.status === 'cancelled' ? 'Order cancelled' : 'Thank you', to: undefined }, { label: order.orderNumber }]} />
        <div className="mt-8 flex flex-wrap items-start justify-between gap-6 border-b border-line pb-8">
          <div>
            <span className="grid h-12 w-12 place-items-center rounded-full bg-forest text-white"><Check className="h-6 w-6" /></span>
            <h1 className="mt-5 text-4xl sm:text-5xl">{order.status === 'cancelled' ? 'Order cancelled' : 'Thank you for your order'}</h1>
            <p className="mt-3 text-sm leading-7 text-muted">Order <span className="font-medium text-ink">{order.orderNumber}</span> {order.guestEmail && <span>· Confirmation sent to {order.guestEmail}</span>}</p>
          </div>
          <div className="flex flex-col items-start gap-3 sm:items-end"><StatusBadge status={order.status} /><StatusBadge status={`payment ${order.paymentStatus}`} /></div>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px]">
          <div className="space-y-10">
            <section>
              <p className="eyebrow mb-5">Status</p>
              <div className="relative grid gap-5 sm:grid-cols-5">
                {STEPS.map((step, index) => {
                  const done = currentStep >= 0 && index <= currentStep;
                  return (
                    <div key={step} className="flex items-start gap-3 sm:block">
                      <span className={done ? 'text-gold' : 'text-line'}>{done ? <CircleCheck className="h-5 w-5" /> : <Clock className="h-5 w-5" />}</span>
                      <span className="text-xs capitalize text-muted sm:mt-2 sm:block">{step}</span>
                    </div>
                  );
                })}
              </div>
              {order.timeline?.length > 0 && (
                <ul className="mt-8 space-y-3 border-t border-line pt-6">
                  {[...order.timeline].reverse().map((entry, i) => (
                    <li key={`${entry.status}-${i}`} className="flex flex-wrap items-baseline gap-3 text-sm">
                      <span className="capitalize text-ink">{entry.status?.replace(/-/g, ' ')}</span>
                      {entry.note && <span className="text-muted">— {entry.note}</span>}
                      <span className="ml-auto text-xs text-muted">{entry.at ? new Date(entry.at).toLocaleString() : ''}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <p className="eyebrow mb-5">Your pieces</p>
              <div className="divide-y divide-line border-y border-line">
                {(order.items || []).map((item, i) => (
                  <div key={item._id || i} className="flex gap-4 py-5">
                    <div className="h-24 w-20 shrink-0 bg-ivory">{item.image && <img src={item.image} alt="" className="h-full w-full object-cover" />}</div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-lg">{item.title}</p>
                      <p className="mt-1 text-xs text-muted">SKU {item.sku} · Qty {item.quantity}</p>
                      {Object.keys(item.attributes || {}).length > 0 && <p className="mt-1 text-xs text-muted">{Object.values(item.attributes).join(' · ')}</p>}
                      {order.status === 'delivered' && <Link to={`/p/${item.slug}`} className="mt-3 inline-block text-xs text-gold-dark underline">Review this piece</Link>}
                    </div>
                    <span className="text-sm">{formatMoney(item.lineTotalMinor, order.currency)}</span>
                  </div>
                ))}
              </div>
            </section>

            {order.tracking && (
              <section className="surface flex flex-wrap items-center gap-4 p-6">
                <Truck className="h-6 w-6 text-gold" />
                <div className="flex-1"><p className="text-sm font-medium">Tracking {order.tracking.provider || ''} {order.tracking.awb && <span className="text-muted">· {order.tracking.awb}</span>}</p>{order.tracking.url && <a href={order.tracking.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-gold-dark underline">Track your parcel</a>}</div>
              </section>
            )}
          </div>

          <aside className="h-fit space-y-8 border border-line bg-white p-6 sm:p-8">
            <div>
              <p className="eyebrow mb-5">Summary</p>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatMoney(order.pricing?.subtotalMinor, order.currency)}</span></div>
                {order.pricing?.discountMinor > 0 && <div className="flex justify-between text-forest"><span>Discount</span><span>− {formatMoney(order.pricing.discountMinor, order.currency)}</span></div>}
                <div className="flex justify-between"><span className="text-muted">Shipping</span><span>{order.pricing?.shippingMinor ? formatMoney(order.pricing.shippingMinor, order.currency) : 'Complimentary'}</span></div>
                <div className="flex justify-between"><span className="text-muted">Tax</span><span>{formatMoney(order.pricing?.taxMinor, order.currency)}</span></div>
                <div className="flex justify-between border-t border-line pt-4 text-base font-medium"><span>Total</span><span>{formatMoney(order.pricing?.totalMinor, order.currency)}</span></div>
              </div>
            </div>
            <div className="border-t border-line pt-6">
              <p className="label">Delivery to</p>
              <p className="text-sm leading-7">{order.shippingAddress?.line1}{order.shippingAddress?.line2 && `, ${order.shippingAddress.line2}`}<br />{order.shippingAddress?.city}, {order.shippingAddress?.state} {order.shippingAddress?.postalCode}<br />{order.shippingAddress?.country} · {order.shippingAddress?.phone}</p>
            </div>
            <div className="border-t border-line pt-6">
              <p className="label">Payment</p>
              <p className="text-sm capitalize">{order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Paid online'} · {order.paymentStatus}</p>
            </div>
            <div className="space-y-3">
              <Link to="/shop" className="btn-primary w-full">Continue shopping <ArrowRight className="h-4 w-4" /></Link>
              {user && <Link to="/account/orders" className="btn-outline w-full">All my orders</Link>}
              {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer" className="inline-flex w-full items-center justify-center gap-2 text-xs text-forest hover:underline"><MessageCircle className="h-4 w-4" /> Share on WhatsApp</a>}
              {!user && <Link to="/contact" className="mt-2 block text-center text-xs text-muted hover:text-gold-dark"><Package className="mr-1 inline h-3.5 w-3.5" /> Need help with this order?</Link>}
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
