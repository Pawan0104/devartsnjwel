import React, { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { AlertTriangle, Check } from 'lucide-react';
import { adminApi } from '../api/endpoints.js';
import { toast } from '../store/uiSlice.js';
import { errorMessage } from '../utils/format.js';
import {
  Button, Checkbox, EmptyState, Field, Input, Skeleton, Textarea,
} from '../components/ui.jsx';
import { SEO } from '../components/SEO.jsx';

const DEFAULTS = {
  storeName: 'Devartsnjewels',
  announcement: '',
  taxRateBps: 300,
  shippingFeeMinor: 0,
  freeShippingThresholdMinor: 0,
  codEnabled: true,
  onlinePaymentEnabled: false,
  whatsappNumber: '',
};

const SETTABLE_KEYS = Object.keys(DEFAULTS);

function validate(form) {
  const errors = {};
  if (!String(form.storeName || '').trim()) errors.storeName = 'Store name is required.';

  const bps = Number(form.taxRateBps);
  if (!Number.isInteger(bps) || bps < 0 || bps > 10000) errors.taxRateBps = 'Enter a whole number between 0 and 10000 (100 bps = 1%).';

  const shipping = Number(form.shippingFeeMinor);
  if (!Number.isInteger(shipping) || shipping < 0) errors.shippingFeeMinor = 'Enter a non-negative integer in paise.';

  const threshold = Number(form.freeShippingThresholdMinor);
  if (!Number.isInteger(threshold) || threshold < 0) errors.freeShippingThresholdMinor = 'Enter a non-negative integer in paise.';

  const digits = String(form.whatsappNumber || '').replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) errors.whatsappNumber = 'Enter a WhatsApp number with 8–15 digits, including country code.';

  return errors;
}

const serialize = (key, value) => {
  if (['taxRateBps', 'shippingFeeMinor', 'freeShippingThresholdMinor'].includes(key)) return Number(value);
  if (['codEnabled', 'onlinePaymentEnabled'].includes(key)) return Boolean(value);
  if (key === 'whatsappNumber') return String(value || '').replace(/\D/g, '');
  return String(value || '').trim();
};

export default function Settings() {
  const dispatch = useDispatch();
  const [form, setForm] = useState(DEFAULTS);
  const [initial, setInitial] = useState(DEFAULTS);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [savedAt, setSavedAt] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    adminApi.settings().then((settings) => {
      if (!active) return;
      const loaded = { ...DEFAULTS, ...(settings || {}) };
      setForm(loaded);
      setInitial(loaded);
      setLoading(false);
    }).catch((err) => {
      if (!active) return;
      setLoadError(errorMessage(err));
      setLoading(false);
    });
    return () => { active = false; };
  }, [reloadKey]);

  const update = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => (current[key] ? { ...current, [key]: undefined } : current));
  };

  const save = async (event) => {
    event.preventDefault();
    const found = validate(form);
    if (Object.keys(found).length) {
      setErrors(found);
      dispatch(toast({ type: 'error', message: 'Please correct the highlighted settings before saving.' }));
      return;
    }
    setErrors({});
    const payload = Object.fromEntries(
      SETTABLE_KEYS
        .filter((key) => serialize(key, form[key]) !== serialize(key, initial[key]))
        .map((key) => [key, serialize(key, form[key])]),
    );
    if (!Object.keys(payload).length) {
      dispatch(toast({ type: 'info', message: 'No settings changes to save.' }));
      return;
    }
    setSaving(true);
    try {
      const updated = await adminApi.saveSettings(payload);
      const returned = updated && typeof updated === 'object'
        ? Object.fromEntries(SETTABLE_KEYS.filter((key) => updated[key] !== undefined).map((key) => [key, updated[key]]))
        : {};
      const next = { ...form, ...returned };
      setForm(next);
      setInitial(next);
      setSavedAt(new Date());
      dispatch(toast({ type: 'success', message: 'Store settings saved.' }));
    } catch (err) {
      dispatch(toast({ type: 'error', message: errorMessage(err) }));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div>
        <SEO title="Settings" path="/admin/settings" noindex />
        <Skeleton className="h-12 w-64" />
        <Skeleton className="mt-8 h-[560px] w-full" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div>
        <SEO title="Settings" path="/admin/settings" noindex />
        <div className="surface">
          <EmptyState icon={AlertTriangle} title="Settings unavailable" description={loadError} action={<Button variant="outline" onClick={() => setReloadKey((key) => key + 1)}>Try again</Button>} />
        </div>
      </div>
    );
  }

  return (
    <div>
      <SEO title="Settings" path="/admin/settings" noindex />
      <div className="border-b border-line pb-7">
        <p className="eyebrow mb-2">Configuration</p>
        <h1 className="text-3xl sm:text-4xl">Store settings</h1>
        <p className="mt-2 text-sm text-muted">Changes apply to checkout, shipping, tax and the storefront announcement bar.</p>
      </div>

      <form onSubmit={save} noValidate className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="surface p-6 sm:p-8">
          <p className="eyebrow mb-6">Storefront</p>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="Store name" required error={errors.storeName}>
              <Input value={form.storeName} onChange={(event) => update('storeName', event.target.value)} maxLength={120} />
            </Field>
            <Field label="WhatsApp number" required error={errors.whatsappNumber} hint="Digits only, include country code.">
              <Input value={form.whatsappNumber} onChange={(event) => update('whatsappNumber', event.target.value)} inputMode="numeric" placeholder="918000000000" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Announcement" error={errors.announcement} hint="Shown in the storefront announcement bar.">
                <Textarea rows={3} value={form.announcement} onChange={(event) => update('announcement', event.target.value)} maxLength={300} />
              </Field>
            </div>
          </div>

          <div className="my-8 h-px w-full bg-line" />
          <p className="eyebrow mb-6">Checkout & pricing</p>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="Tax rate (basis points)" required error={errors.taxRateBps} hint="300 bps = 3%. Whole numbers only.">
              <Input type="number" min={0} max={10000} step={1} value={form.taxRateBps} onChange={(event) => update('taxRateBps', event.target.value)} />
            </Field>
            <Field label="Shipping fee (paise)" required error={errors.shippingFeeMinor} hint="Integer paise charged below the free-shipping threshold.">
              <Input type="number" min={0} step={1} value={form.shippingFeeMinor} onChange={(event) => update('shippingFeeMinor', event.target.value)} />
            </Field>
            <Field label="Free shipping threshold (paise)" required error={errors.freeShippingThresholdMinor} hint="Integer paise. 0 means no threshold.">
              <Input type="number" min={0} step={1} value={form.freeShippingThresholdMinor} onChange={(event) => update('freeShippingThresholdMinor', event.target.value)} />
            </Field>
            <div className="flex flex-col justify-center gap-4">
              <Checkbox label="Cash on delivery enabled" checked={Boolean(form.codEnabled)} onChange={(event) => update('codEnabled', event.target.checked)} />
              <Checkbox label="Online payment enabled" checked={Boolean(form.onlinePaymentEnabled)} onChange={(event) => update('onlinePaymentEnabled', event.target.checked)} />
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-4 border-t border-line pt-6">
            <Button type="submit" loading={saving}>Save settings</Button>
            {savedAt && (
              <span className="inline-flex items-center gap-2 text-xs text-forest">
                <Check className="h-4 w-4" /> Full settings saved at {savedAt.toLocaleTimeString()}
              </span>
            )}
          </div>
        </section>

        <aside className="space-y-6">
          <div className="surface p-6">
            <p className="eyebrow mb-3">Read this first</p>
            <p className="text-sm leading-7 text-muted">
              The public settings endpoint returns only storefront-facing values — for example, it omits the
              shipping fee. Saving returns the full settings document, so every value loaded above is refreshed
              from the server immediately after a successful save.
            </p>
          </div>
          <div className="border border-line bg-ink p-6 text-white">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-light">Currency</p>
            <p className="mt-3 font-display text-3xl">{form.currency || 'INR'}</p>
            <p className="mt-3 text-xs leading-6 text-white/55">Money fields on this page are stored as integer paise. Currency is fixed by the storefront environment.</p>
          </div>
        </aside>
      </form>
    </div>
  );
}
