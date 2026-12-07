import React, { useEffect, useState } from 'react';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { authApi } from '../../api/endpoints.js';
import { toast } from '../../store/uiSlice.js';
import { errorMessage } from '../../utils/format.js';
import {
  Button, Checkbox, EmptyState, Field, Input, Modal, Select, Skeleton,
} from '../../components/ui.jsx';

const EMPTY = { label: 'home', line1: '', line2: '', city: '', state: '', postalCode: '', country: 'India', phone: '', isDefault: false };

export default function Addresses() {
  const dispatch = useDispatch();
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await authApi.addresses.list();
      setAddresses(Array.isArray(res) ? res : []);
    } catch (e) { setError(errorMessage(e)); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openForm = (address) => {
    setEditing(address?._id || null);
    setForm(address ? { ...EMPTY, ...address } : EMPTY);
    setError('');
    setOpen(true);
  };

  const save = async (e) => {
    e.preventDefault();
    if (form.line1.trim().length < 3 || form.city.trim().length < 2 || form.state.trim().length < 2 || form.postalCode.trim().length < 3 || form.phone.trim().length < 8) {
      setError('Please complete all required address fields.');
      return;
    }
    setBusy(true);
    try {
      const payload = {
        label: form.label, line1: form.line1.trim(), line2: form.line2?.trim() || undefined,
        city: form.city.trim(), state: form.state.trim(), postalCode: form.postalCode.trim(),
        country: form.country.trim(), phone: form.phone.trim(), isDefault: Boolean(form.isDefault),
      };
      if (editing) await authApi.addresses.update(editing, payload);
      else await authApi.addresses.create(payload);
      dispatch(toast({ message: editing ? 'Address updated.' : 'Address added.' }));
      setOpen(false);
      await load();
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  };

  const remove = async (address) => {
    if (!window.confirm(`Remove the ${address.label} address?`)) return;
    try {
      await authApi.addresses.remove(address._id);
      dispatch(toast({ message: 'Address removed.' }));
      await load();
    } catch (e) { dispatch(toast({ type: 'error', message: errorMessage(e) })); }
  };

  const makeDefault = async (address) => {
    try {
      await authApi.addresses.update(address._id, { ...address, isDefault: true });
      dispatch(toast({ message: 'Default address updated.' }));
      await load();
    } catch (e) { dispatch(toast({ type: 'error', message: errorMessage(e) })); }
  };

  if (loading) return <div className="space-y-4"><Skeleton className="h-32 w-full" /><Skeleton className="h-32 w-full" /></div>;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="eyebrow">Address book</p>
        <Button onClick={() => openForm(null)}><Plus className="h-4 w-4" /> Add address</Button>
      </div>
      {error && !open && <p className="mb-5 text-sm text-red-600">{error}</p>}
      {!addresses.length ? (
        <EmptyState icon={MapPin} title="No saved addresses" description="Add an address to make checkout quicker next time." action={<Button onClick={() => openForm(null)}>Add your first address</Button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((address) => (
            <article key={address._id} className="surface p-6">
              <div className="flex items-start justify-between gap-4">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-dark">{address.label}</p>
                {address.isDefault && <span className="text-[10px] uppercase tracking-[0.14em] text-muted">Default</span>}
              </div>
              <p className="mt-4 text-sm leading-7">{address.line1}{address.line2 && <>, {address.line2}</>}<br />{address.city}, {address.state} {address.postalCode}<br />{address.country}<br />{address.phone}</p>
              <div className="mt-5 flex flex-wrap gap-4 border-t border-line pt-4 text-xs">
                <button type="button" onClick={() => openForm(address)} className="inline-flex items-center gap-1 text-muted hover:text-gold-dark"><Pencil className="h-3.5 w-3.5" /> Edit</button>
                {!address.isDefault && <button type="button" onClick={() => makeDefault(address)} className="text-muted hover:text-gold-dark">Make default</button>}
                <button type="button" onClick={() => remove(address)} className="inline-flex items-center gap-1 text-muted hover:text-red-600"><Trash2 className="h-3.5 w-3.5" /> Remove</button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit address' : 'Add address'}>
        <form onSubmit={save} className="space-y-5">
          {error && <p role="alert" className="border-l-4 border-red-500 bg-red-50 px-4 py-3 text-xs text-red-700">{error}</p>}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Label"><Select value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })}><option value="home">Home</option><option value="work">Work</option><option value="other">Other</option></Select></Field>
            <Field label="Phone" required><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" required /></Field>
          </div>
          <Field label="Address line 1" required><Input value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} required /></Field>
          <Field label="Address line 2"><Input value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} /></Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="City" required><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required /></Field>
            <Field label="State" required><Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} required /></Field>
            <Field label="Postal code" required><Input value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} required /></Field>
            <Field label="Country" required><Input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} required /></Field>
          </div>
          <Checkbox checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} label="Use this as my default delivery address" />
          <div className="flex gap-3 pt-2"><Button type="submit" loading={busy}>Save address</Button><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button></div>
        </form>
      </Modal>
    </div>
  );
}
