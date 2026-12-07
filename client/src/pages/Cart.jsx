import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowRight, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import {
  applyCoupon, removeCartItem, removeCoupon, updateCartItem,
} from '../store/cartSlice.js';
import { toast } from '../store/uiSlice.js';
import { errorMessage, formatMoney } from '../utils/format.js';
import {
  Breadcrumbs, Button, EmptyState, Input, Price, QuantityStepper,
} from '../components/ui.jsx';
import { SEO } from '../components/SEO.jsx';

export default function Cart() {
  const dispatch = useDispatch();
  const cartState = useSelector((s) => s.cart);
  // The store slices receive the API envelope; read the hydrated cart from it.
  const cart = cartState?.data?.items ? cartState.data : cartState;
  const items = Array.isArray(cart.items) ? cart.items : [];
  const pricing = cart.pricing || {};
  const [coupon, setCoupon] = useState('');
  const [busy, setBusy] = useState('');

  const run = async (label, action, message) => {
    setBusy(label);
    try {
      await dispatch(action).unwrap();
      if (message) dispatch(toast({ message }));
    } catch (e) {
      dispatch(toast({ type: 'error', message: errorMessage(e) }));
    } finally { setBusy(''); }
  };

  const submitCoupon = (e) => {
    e.preventDefault();
    if (!coupon.trim()) return;
    run('coupon', applyCoupon(coupon.trim()), 'Coupon applied.');
  };

  return (
    <>
      <SEO title="Your bag" description="Review the pieces in your Devartsnjewels bag." path="/cart" noindex />
      <div className="container-aurelia py-10 sm:py-14">
        <Breadcrumbs items={[{ label: 'Your bag' }]} />
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-4xl sm:text-5xl">Your bag</h1>
          <p className="text-xs uppercase tracking-[0.16em] text-muted">{cart.itemCount || 0} {cart.itemCount === 1 ? 'piece' : 'pieces'}</p>
        </div>

        {!items.length ? (
          <EmptyState icon={ShoppingBag} title="Your bag is empty" description="Every piece begins with a moment of curiosity. Explore the collection and find yours." action={<Link to="/shop" className="btn-primary">Explore jewellery <ArrowRight className="h-4 w-4" /></Link>} />
        ) : (
          <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_380px]">
            <div className="divide-y divide-line border-y border-line">
              {items.map((item) => (
                <div key={item._id} className="flex gap-5 py-6">
                  <Link to={`/p/${item.slug}`} className="h-32 w-24 shrink-0 bg-ivory sm:h-40 sm:w-32">
                    {item.image && <img src={item.image} alt={item.title} className="h-full w-full object-cover" />}
                  </Link>
                  <div className="flex flex-1 flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Link to={`/p/${item.slug}`} className="font-display text-xl leading-tight hover:text-gold-dark">{item.title}</Link>
                        <p className="mt-1 text-[11px] text-muted">SKU {item.sku || '—'}</p>
                        {Object.keys(item.attributes || {}).length > 0 && <p className="mt-2 text-xs text-muted">{Object.values(item.attributes).join(' · ')}</p>}
                        {item.madeToOrder && <p className="mt-2 text-xs text-gold-dark">Made to order · {item.leadTimeDays || 7} business days</p>}
                      </div>
                      <button type="button" aria-label={`Remove ${item.title}`} onClick={() => run(item._id, removeCartItem(item._id))} disabled={busy === item._id} className="p-1 text-muted hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <QuantityStepper value={item.quantity} max={20} onChange={(quantity) => run(`${item._id}-qty`, updateCartItem({ id: item._id, quantity }))} />
                      <span className="text-sm font-medium">{formatMoney((item.unitPriceMinor || 0) * item.quantity, cart.currency)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <aside className="h-fit border border-line bg-white p-6 sm:p-8 lg:sticky lg:top-28">
              <p className="eyebrow mb-5">Order summary</p>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatMoney(pricing.subtotalMinor, cart.currency)}</span></div>
                {pricing.discountMinor > 0 && <div className="flex justify-between text-forest"><span>Discount{cart.coupon?.code ? ` (${cart.coupon.code})` : ''}</span><span>− {formatMoney(pricing.discountMinor, cart.currency)}</span></div>}
                <div className="flex justify-between"><span className="text-muted">Shipping</span><span>{pricing.shippingMinor ? formatMoney(pricing.shippingMinor, cart.currency) : 'Complimentary'}</span></div>
                <div className="flex justify-between"><span className="text-muted">Tax</span><span>{formatMoney(pricing.taxMinor, cart.currency)}</span></div>
              </div>

              {cart.coupon?.code ? (
                <div className="mt-6 flex items-center justify-between border border-line bg-ivory px-4 py-3 text-sm">
                  <span className="inline-flex items-center gap-2"><Tag className="h-4 w-4 text-gold" /> {cart.coupon.code}</span>
                  <button type="button" onClick={() => run('coupon-remove', removeCoupon(), 'Coupon removed.')} aria-label="Remove coupon" className="text-muted hover:text-gold-dark"><X className="h-4 w-4" /></button>
                </div>
              ) : (
                <form onSubmit={submitCoupon} className="mt-6 flex gap-2">
                  <label htmlFor="coupon-code" className="sr-only">Coupon code</label>
                  <Input id="coupon-code" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Coupon code" className="py-2.5" />
                  <Button type="submit" variant="outline" loading={busy === 'coupon'} className="px-4 py-2.5">Apply</Button>
                </form>
              )}

              <div className="mt-6 flex items-center justify-between border-t border-line pt-5 text-base font-medium">
                <span>Total</span><Price minor={pricing.totalMinor} currency={cart.currency} />
              </div>
              <Link to="/checkout" className="btn-primary mt-7 w-full">Secure checkout <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/shop" className="mt-4 block text-center text-xs uppercase tracking-[0.16em] text-muted hover:text-gold-dark">Continue shopping</Link>
            </aside>
          </div>
        )}
      </div>
    </>
  );
}
