import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Star } from 'lucide-react';
import { userApi } from '../../api/endpoints.js';
import { toast } from '../../store/uiSlice.js';
import { errorMessage } from '../../utils/format.js';
import {
  Badge, Button, EmptyState, Field, Input, Select, Skeleton, Textarea,
} from '../../components/ui.jsx';

export default function Reviews() {
  const dispatch = useDispatch();
  const recent = useSelector((s) => s.recentlyViewed.items);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({ productId: '', rating: '5', title: '', body: '' });

  useEffect(() => {
    let active = true;
    userApi.myReviews().then((res) => { if (active) { setReviews(Array.isArray(res) ? res : []); setLoading(false); } }).catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!/^[a-f\d]{24}$/i.test(form.productId.trim())) { dispatch(toast({ type: 'error', message: 'Enter a valid 24-character product ID, or choose a recently viewed piece.' })); return; }
    if (form.title.trim().length < 3 || form.body.trim().length < 10) { dispatch(toast({ type: 'error', message: 'Add a title (3+ characters) and review (10+ characters).' })); return; }
    setSending(true);
    try {
      await userApi.createReview({ productId: form.productId.trim(), rating: Number(form.rating), title: form.title.trim(), body: form.body.trim() });
      dispatch(toast({ message: 'Review submitted for approval. Thank you!' }));
      setForm({ productId: '', rating: '5', title: '', body: '' });
      const res = await userApi.myReviews();
      setReviews(Array.isArray(res) ? res : []);
    } catch (e) { dispatch(toast({ type: 'error', message: errorMessage(e) })); }
    finally { setSending(false); }
  };

  if (loading) return <div className="space-y-4"><Skeleton className="h-28 w-full" /><Skeleton className="h-28 w-full" /></div>;

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
      <div>
        <p className="eyebrow mb-6">My reviews</p>
        {reviews.length ? (
          <div className="space-y-4">
            {reviews.map((review) => (
              <article key={review._id} className="surface p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div><p className="font-medium">{review.title || 'Review'}</p><p className="mt-1 text-xs text-muted">{review.productId?.title || 'Product'}</p></div>
                  <div className="flex items-center gap-3"><Badge tone={review.status === 'approved' ? 'green' : review.status === 'rejected' ? 'dark' : 'gold'}>{review.status}</Badge><span className="inline-flex items-center gap-1 text-xs text-gold"><Star className="h-3.5 w-3.5 fill-gold" /> {review.rating}/5</span></div>
                </div>
                <p className="mt-4 text-sm leading-7 text-muted">{review.body}</p>
                {review.productId?.slug && <Link to={`/p/${review.productId.slug}`} className="mt-3 inline-block text-xs text-gold-dark underline">View piece</Link>}
              </article>
            ))}
          </div>
        ) : <EmptyState icon={Star} title="No reviews yet" description="Tell us about a piece you own — your note helps others choose." />}
      </div>

      <aside className="h-fit border border-line bg-white p-6">
        <p className="eyebrow mb-5">Write a review</p>
        <form onSubmit={submit} className="space-y-5">
          {recent.length > 0 && (
            <Field label="Recently viewed piece" hint="Selecting a piece fills in its product ID.">
              <Select value={form.productId} onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))}>
                <option value="">Choose a piece…</option>
                {recent.filter((item) => item._id).map((item) => <option key={item.slug} value={item._id}>{item.title}</option>)}
              </Select>
            </Field>
          )}
          <Field label="Product ID" required hint="The 24-character ID of the piece you're reviewing.">
            <Input value={form.productId} onChange={(e) => setForm((f) => ({ ...f, productId: e.target.value }))} placeholder="e.g. 64a1b2c3d4e5f60718293a4b" required />
          </Field>
          <Field label="Rating" required><Select value={form.rating} onChange={(e) => setForm((f) => ({ ...f, rating: e.target.value }))}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}</Select></Field>
          <Field label="Title" required><Input value={form.title} maxLength={120} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Sum it up" required /></Field>
          <Field label="Review" required><Textarea rows={4} value={form.body} maxLength={2000} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))} placeholder="What did you love about it?" required /></Field>
          <Button type="submit" loading={sending} className="w-full">Submit review</Button>
          <p className="text-xs leading-6 text-muted">Reviews are published after our team approves them.</p>
        </form>
      </aside>
    </div>
  );
}
