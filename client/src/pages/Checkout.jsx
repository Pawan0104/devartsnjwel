import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Check, CreditCard, LockKeyhole, MapPin, Truck } from 'lucide-react';
import { authApi, checkoutApi } from '../api/endpoints.js';
import { clearCart, fetchCart } from '../store/cartSlice.js';
import { toast } from '../store/uiSlice.js';
import { cx, errorMessage, formatMoney } from '../utils/format.js';
import {
  Breadcrumbs, Button, Checkbox, EmptyState, Field, Input, Price, Select, Textarea,
} from '../components/ui.jsx';
import { SEO } from '../components/SEO.jsx';

const EMPTY_ADDRESS = { label: 'home', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'India', phone: '' };

function validateAddress(address) {
  if (!['home', 'work', 'other'].includes(address.label)) return 'Choose an address label.';
  if (address.line1.trim().length < 3) return 'Enter a street address (3+ characters).';
  if (address.city.trim().length < 2) return 'Enter a city.';
  if (address.state.trim().length < 2) return 'Enter a state or region.';
  if (address.postalCode.trim().length < 3) return 'Enter a postal code.';
  if (address.country.trim().length < 2) return 'Enter a country.';
  if (address.phone.trim().length < 8) return 'Enter a valid phone number.';
  return '';
}

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-razorpay="checkout"]');
    const script = existing || document.createElement('script');
    if (!existing) {
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.dataset.razorpay = 'checkout';
      document.body.appendChild(script);
    }
    script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error('Payment gateway could not be loaded.')));
    script.onerror = () => reject(new Error('Payment gateway could not be loaded. Check your connection.'));
  });
}

function AddressFields({ value, onChange, prefix }) {
  const set = (key, fieldValue) => onChange({ ...value, [key]: fieldValue });
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field label="Address label">
        <Select value={value.label} onChange={(e) => set('label', e.target.value)} id={`${prefix}-label`}>
          <option value="home">Home</option><option value="work">Work</option><option value="other">Other</option>
        </Select>
      </Field>
      <Field label="Phone" required><Input id={`${prefix}-phone`} value={value.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+91 98765 43210" inputMode="tel" required /></Field>
      <div className="sm:col-span-2"><Field label="Address line 1" required><Input id={`${prefix}-line1`} value={value.line1} onChange={(e) => set('line1', e.target.value)} placeholder="Flat, building and street" required /></Field></div>
      <div className="sm:col-span-2"><Field label="Address line 2"><Input id={`${prefix}-line2`} value={value.line2} onChange={(e) => set('line2', e.target.value)} placeholder="Landmark, area (optional)" /></Field></div>
      <Field label="City" required><Input id={`${prefix}-city`} value={value.city} onChange={(e) => set('city', e.target.value)} required /></Field>
      <Field label="State / region" required><Input id={`${prefix}-state`} value={value.state} onChange={(e) => set('state', e.target.value)} required /></Field>
      <Field label="Postal code" required><Input id={`${prefix}-postal`} value={value.postalCode} onChange={(e) => set('postalCode', e.target.value)} required /></Field>
      <Field label="Country" required><Input id={`${prefix}-country`} value={value.country} onChange={(e) => set('country', e.target.value)} required /></Field>
    </div>
  );
}

export default function Checkout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const cartState = useSelector((s) => s.cart);
  const settings = useSelector((s) => s.catalog.settings) || {};
  const cart = cartState?.data?.items ? cartState.data : cartState;
  const items = Array.isArray(cart.items) ? cart.items : [];
  const pricing = cart.pricing || {};
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState('new');
  const [shipping, setShipping] = useState(EMPTY_ADDRESS);
  const [billingSame, setBillingSame] = useState(true);
  const [billing, setBilling] = useState(EMPTY_ADDRESS);
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [payment, setPayment] = useState('');
  const [placing, setPlacing] = useState(false);
  const [formError, setFormError] = useState('');
  const keyRef = useRef(null);

  const onlineAvailable = Boolean(settings.onlinePaymentEnabled) && Boolean(user);
  const codAvailable = settings.codEnabled !== false;

  useEffect(() => {
    if (!user) return;
    let active = true;
    authApi.addresses.list().then((res) => {
      if (!active) return;
      const list = Array.isArray(res) ? res : [];
      setAddresses(list);
      const first = list.find((a) => a.isDefault) || list[0];
      if (first) { setSelectedAddress(first._id); setShipping({ ...EMPTY_ADDRESS, ...first }); }
    }).catch(() => {});
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    if (!payment || (payment === 'razorpay' && !onlineAvailable) || (payment === 'cod' && !codAvailable)) {
      setPayment(onlineAvailable ? 'razorpay' : codAvailable ? 'cod' : '');
    }
  }, [onlineAvailable, codAvailable, payment]);

  const madeToOrder = useMemo(() => items.some((item) => item.madeToOrder), [items]);

  const selectSaved = (id) => {
    setSelectedAddress(id);
    const found = addresses.find((a) => a._id === id);
    if (found) setShipping({ ...EMPTY_ADDRESS, ...found });
  };

  const place = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!items.length) { setFormError('Your bag is empty.'); return; }
    const addressError = validateAddress(shipping);
    if (addressError) { setFormError(addressError); return; }
    if (!billingSame) {
      const billingError = validateAddress(billing);
      if (billingError) { setFormError(`Billing address: ${billingError}`); return; }
    }
    if (!user && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setFormError('Enter a valid email address for your order confirmation.'); return; }
    if (!payment) { setFormError('Choose a payment method.'); return; }

    const payload = {
      shippingAddress: {
        label: shipping.label, line1: shipping.line1.trim(), line2: shipping.line2.trim(),
        city: shipping.city.trim(), state: shipping.state.trim(), postalCode: shipping.postalCode.trim(),
        country: shipping.country.trim(), phone: shipping.phone.trim(),
      },
      billingSameAsShipping: billingSame,
      paymentMethod: payment,
      notes: notes.trim() || undefined,
    };
    if (!billingSame) {
      payload.billingAddress = {
        label: billing.label, line1: billing.line1.trim(), line2: billing.line2.trim(),
        city: billing.city.trim(), state: billing.state.trim(), postalCode: billing.postalCode.trim(),
        country: billing.country.trim(), phone: billing.phone.trim(),
      };
    }
    if (!user) payload.email = email.trim();
    if (cart.coupon?.code) payload.couponCode = cart.coupon.code;

    if (!keyRef.current) keyRef.current = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setPlacing(true);
    try {
      const res = await checkoutApi.placeOrder(payload, keyRef.current);
      const order = res?.data || res;
      dispatch(clearCart());
      dispatch(fetchCart());

      if (payment === 'cod') {
        if (user) {
          try { await checkoutApi.confirmCod(order._id); }
          catch { dispatch(toast({ type: 'info', message: 'Your cash-on-delivery order is confirmed. Payment is collected on delivery.' })); }
        } else {
          dispatch(toast({ type: 'info', message: 'Your order is confirmed. Payment is collected on delivery.' }));
        }
        navigate(`/order/${order._id}${user ? '' : `?email=${encodeURIComponent(email.trim())}`}`);
        return;
      }

      const paymentRes = await checkoutApi.razorpayOrder(order._id);
      const config = paymentRes?.data || paymentRes;
      const Razorpay = await loadRazorpay();
      const instance = new Razorpay({
        key: config.keyId,
        amount: config.amount,
        currency: config.currency || cart.currency || 'INR',
        name: 'Devartsnjewels',
        description: `Order ${order.orderNumber}`,
        order_id: config.orderId,
        prefill: { email: user?.email || email.trim(), contact: shipping.phone.trim(), name: user?.name || '' },
        notes: { orderId: order._id },
        theme: { color: '#B08D57' },
        handler: async (response) => {
          try {
            await checkoutApi.verifyRazorpay({
              orderId: order._id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
            dispatch(toast({ message: 'Payment confirmed. Thank you!' }));
            navigate(`/order/${order._id}`);
          } catch (e) {
            dispatch(toast({ type: 'error', message: `Payment received but verification failed: ${errorMessage(e)}` }));
            navigate(`/order/${order._id}`);
          }
        },
      });
      instance.open();
      setPlacing(false);
    } catch (e) {
      dispatch(toast({ type: 'error', message: errorMessage(e) }));
      setFormError(errorMessage(e));
      setPlacing(false);
    }
  };

  if (!items.length) {
    return (
      <div className="container-aurelia py-16">
        <Breadcrumbs items={[{ label: 'Checkout' }]} />
        <EmptyState title="Nothing to check out yet" description="Add a piece to your bag to continue." action={<Link to="/shop" className="btn-primary">Browse jewellery</Link>} />
      </div>
    );
  }

  return (
    <>
      <SEO title="Secure checkout" description="Complete your Devartsnjewels order." path="/checkout" noindex />
      <div className="container-aurelia py-10 sm:py-14">
        <Breadcrumbs items={[{ label: 'Bag', to: '/cart' }, { label: 'Checkout' }]} />
        <h1 className="mt-6 text-4xl sm:text-5xl">Checkout</h1>
        <form onSubmit={place} className="mt-10 grid gap-12 lg:grid-cols-[1fr_380px]">
          <div className="space-y-10">
            {!user && (
              <section className="surface p-6 sm:p-8">
                <p className="eyebrow mb-5">Contact</p>
                <Field label="Email for order confirmation" required hint="We'll send your order details here."><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="your@email.com" required /></Field>
                <p className="mt-4 text-xs text-muted">Already have an account? <Link to="/login" state={{ from: '/checkout' }} className="link-underline text-ink">Sign in</Link> to use saved addresses.</p>
              </section>
            )}

            <section className="surface p-6 sm:p-8">
              <p className="eyebrow mb-5">Delivery address</p>
              {user && addresses.length > 0 && (
                <div className="mb-7">
                  <Field label="Saved addresses">
                    <Select value={selectedAddress} onChange={(e) => selectSaved(e.target.value)}>
                      <option value="new">Use a new address</option>
                      {addresses.map((a) => <option key={a._id} value={a._id}>{a.label} — {a.line1}, {a.city}</option>)}
                    </Select>
                  </Field>
                </div>
              )}
              <AddressFields value={shipping} onChange={setShipping} prefix="shipping" />
              <div className="mt-6"><Checkbox checked={billingSame} onChange={(e) => setBillingSame(e.target.checked)} label="Billing address is the same as delivery" /></div>
              {!billingSame && (
                <div className="mt-7 border-t border-line pt-7">
                  <p className="label">Billing address</p>
                  <AddressFields value={billing} onChange={setBilling} prefix="billing" />
                </div>
              )}
              <p className="mt-6 flex items-start gap-2 text-xs leading-6 text-muted"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> We deliver to the address above with tracking and insured packaging.</p>
            </section>

            <section className="surface p-6 sm:p-8">
              <p className="eyebrow mb-5">Delivery</p>
              <p className="flex items-start gap-3 text-sm leading-7 text-muted"><Truck className="mt-0.5 h-4 w-4 shrink-0 text-gold" /> {madeToOrder ? 'Your bag contains made-to-order pieces, which take longer to prepare.' : 'Ready-to-ship pieces are dispatched in 2–4 business days.'} You’ll receive tracking as soon as your order leaves the atelier.</p>
              <div className="mt-5"><Field label="Order notes (optional)"><Textarea rows={3} value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} placeholder="Gifting note, delivery instructions…" /></Field></div>
            </section>

            <section className="surface p-6 sm:p-8">
              <p className="eyebrow mb-5">Payment</p>
              <div className="space-y-3">
                <label className={cx('flex cursor-pointer items-start gap-4 border p-5 transition', payment === 'razorpay' ? 'border-gold bg-ivory' : 'border-line', !onlineAvailable && 'cursor-not-allowed opacity-60')}>
                  <input type="radio" name="payment" value="razorpay" checked={payment === 'razorpay'} disabled={!onlineAvailable} onChange={() => setPayment('razorpay')} className="mt-1 h-4 w-4 accent-gold" />
                  <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                  <span><span className="block text-sm font-medium">Pay online (Razorpay)</span><span className="mt-1 block text-xs leading-5 text-muted">{!settings.onlinePaymentEnabled ? 'Online payments are not configured for this store.' : !user ? 'Sign in to pay online. Guests can choose cash on delivery.' : 'Cards, UPI and net banking. Payment is verified before confirmation.'}</span>{!user && settings.onlinePaymentEnabled && <Link to="/login" state={{ from: '/checkout' }} className="mt-2 inline-block text-xs text-gold-dark underline">Sign in</Link>}</span>
                </label>
                <label className={cx('flex cursor-pointer items-start gap-4 border p-5 transition', payment === 'cod' ? 'border-gold bg-ivory' : 'border-line', !codAvailable && 'cursor-not-allowed opacity-60')}>
                  <input type="radio" name="payment" value="cod" checked={payment === 'cod'} disabled={!codAvailable} onChange={() => setPayment('cod')} className="mt-1 h-4 w-4 accent-gold" />
                  <Truck className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                  <span><span className="block text-sm font-medium">Cash on delivery</span><span className="mt-1 block text-xs leading-5 text-muted">Pay when your piece arrives. {!user && 'Your order will be confirmed immediately.'}</span></span>
                </label>
              </div>
            </section>
          </div>

          <aside className="h-fit border border-line bg-white p-6 sm:p-8 lg:sticky lg:top-28">
            <p className="eyebrow mb-5">Your order</p>
            <div className="max-h-72 space-y-4 overflow-y-auto border-b border-line pb-5">
              {items.map((item) => (
                <div key={item._id} className="flex gap-3">
                  <div className="h-16 w-14 shrink-0 bg-ivory">{item.image && <img src={item.image} alt="" className="h-full w-full object-cover" />}</div>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm">{item.title}</p><p className="text-xs text-muted">Qty {item.quantity}</p></div>
                  <span className="text-sm">{formatMoney((item.unitPriceMinor || 0) * item.quantity, cart.currency)}</span>
                </div>
              ))}
            </div>
            <div className="mt-5 space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-muted">Subtotal</span><span>{formatMoney(pricing.subtotalMinor, cart.currency)}</span></div>
              {pricing.discountMinor > 0 && <div className="flex justify-between text-forest"><span>Discount</span><span>− {formatMoney(pricing.discountMinor, cart.currency)}</span></div>}
              <div className="flex justify-between"><span className="text-muted">Shipping</span><span>{pricing.shippingMinor ? formatMoney(pricing.shippingMinor, cart.currency) : 'Complimentary'}</span></div>
              <div className="flex justify-between"><span className="text-muted">Tax</span><span>{formatMoney(pricing.taxMinor, cart.currency)}</span></div>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-line pt-5 text-base font-medium"><span>Total</span><Price minor={pricing.totalMinor} currency={cart.currency} /></div>
            {formError && <p role="alert" className="mt-5 border-l-4 border-red-500 bg-red-50 px-4 py-3 text-xs text-red-700">{formError}</p>}
            <Button type="submit" loading={placing} disabled={!payment || (!codAvailable && !onlineAvailable)} className="mt-6 w-full"><LockKeyhole className="h-4 w-4" /> Place order</Button>
            <p className="mt-4 flex items-center justify-center gap-2 text-[11px] text-muted"><Check className="h-3.5 w-3.5 text-gold" /> Prices are confirmed by our atelier before dispatch.</p>
            <Link to="/cart" className="mt-4 block text-center text-xs uppercase tracking-[0.16em] text-muted hover:text-gold-dark">Back to bag</Link>
          </aside>
        </form>
      </div>
    </>
  );
}
