import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowRight, Clock, Heart, Play, RotateCcw, ShieldCheck, ShoppingBag, Star, Truck, ZoomIn,
} from 'lucide-react';
import { catalogApi, userApi } from '../api/endpoints.js';
import { addToCart, closeCartDrawer } from '../store/cartSlice.js';
import { toggleWishlist } from '../store/wishlistSlice.js';
import { viewProduct } from '../store/recentlyViewedSlice.js';
import { toast } from '../store/uiSlice.js';
import { cx, errorMessage, formatMoney } from '../utils/format.js';
import {
  Accordion, Badge, Breadcrumbs, Button, EmptyState, Field, Input, Modal, Price,
  QuantityStepper, Rating, SectionHeading, Select, Skeleton, Textarea,
} from '../components/ui.jsx';
import { Configurator, defaultConfiguration } from '../components/Configurator.jsx';
import { ProductCard } from '../components/ProductCard.jsx';
import { QuickView } from '../components/QuickView.jsx';
import { SEO, breadcrumbJsonLd, productJsonLd } from '../components/SEO.jsx';

const DELIVERY_NOTE = 'Complimentary insured shipping and discreet packaging on every order.';

function Gallery({ product, onVideo }) {
  const images = product?.images || [];
  const hasVideo = Boolean(product?.video?.url);
  const media = useMemo(() => [
    ...images.map((image, index) => ({ type: 'image', url: image.url, alt: image.alt || product?.title, key: image.url || index })),
    ...(hasVideo ? [{ type: 'video', key: 'video' }] : []),
  ], [images, hasVideo, product?.title]);
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(null);
  const current = media[active] || media[0];

  useEffect(() => { setActive(0); setZoom(null); }, [product?._id]);

  const onMove = (e) => {
    if (current?.type !== 'image') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setZoom({ x, y });
  };

  return (
    <div>
      <div className="relative aspect-[4/5] overflow-hidden bg-[#F3EDE4]" onMouseMove={onMove} onMouseLeave={() => setZoom(null)}>
        {current?.type === 'video' ? (
          <button type="button" onClick={() => onVideo(product.video.url)} className="group grid h-full w-full place-items-center bg-ink text-white" aria-label="Play product video">
            <span className="grid h-20 w-20 place-items-center rounded-full border border-white/50 transition group-hover:bg-white group-hover:text-ink"><Play className="h-7 w-7" /></span>
            <span className="absolute bottom-6 text-xs uppercase tracking-[0.2em]">Play film</span>
          </button>
        ) : (
          <>
            <img src={current?.url} alt={current?.alt || product?.title} className="h-full w-full object-cover" />
            <span className="pointer-events-none absolute bottom-4 right-4 hidden items-center gap-2 bg-white/85 px-3 py-2 text-[10px] uppercase tracking-[0.16em] text-muted lg:inline-flex"><ZoomIn className="h-3.5 w-3.5" /> Hover to zoom</span>
            {zoom && (
              <div
                aria-hidden="true"
                className="zoom-lens pointer-events-none absolute left-2 top-2 hidden h-52 w-52 lg:block"
                style={{ backgroundImage: `url(${current.url})`, backgroundPosition: `${zoom.x}% ${zoom.y}%`, backgroundSize: '210% 210%' }}
              />
            )}
          </>
        )}
      </div>
      {media.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-3">
          {media.map((item, index) => (
            <button
              key={item.key}
              type="button"
              onClick={() => { setActive(index); setZoom(null); }}
              aria-label={item.type === 'video' ? 'View product video' : `View image ${index + 1}`}
              aria-pressed={active === index}
              className={cx('relative h-20 w-16 overflow-hidden border-2 bg-ivory transition', active === index ? 'border-gold' : 'border-transparent hover:border-line')}
            >
              {item.type === 'video' ? <span className="grid h-full w-full place-items-center bg-ink text-white"><Play className="h-4 w-4" /></span> : <img src={item.url} alt="" loading="lazy" className="h-full w-full object-cover" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const wishlistState = useSelector((s) => s.wishlist.items);
  const recent = useSelector((s) => s.recentlyViewed.items);

  const [data, setData] = useState(null);
  const [configuration, setConfiguration] = useState({});
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [reviews, setReviews] = useState([]);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', body: '' });
  const [reviewSending, setReviewSending] = useState(false);
  const [quickView, setQuickView] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const product = data?.product;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setData(null);
    setConfiguration({});
    setQuote(null);
    catalogApi.product(slug).then((res) => {
      if (!active) return;
      const payload = res?.data || res;
      setData(payload);
      setConfiguration(defaultConfiguration(payload?.product));
      setLoading(false);
      if (payload?.product) {
        dispatch(viewProduct({
          _id: payload.product._id,
          slug: payload.product.slug,
          title: payload.product.title,
          image: payload.product.images?.[0]?.url,
          basePriceMinor: payload.product.basePriceMinor,
          currency: payload.product.currency,
        }));
      }
    }).catch((e) => { if (active) { setError(errorMessage(e)); setLoading(false); } });
    return () => { active = false; };
  }, [slug, dispatch]);

  useEffect(() => {
    if (!product?._id) return undefined;
    let active = true;
    setQuoteLoading(true);
    setQuote(null);
    const timer = setTimeout(() => {
      catalogApi.quote(product._id, configuration).then((res) => {
        if (active) setQuote(res?.data || res);
      }).catch(() => { if (active) setQuote(null); }).finally(() => { if (active) setQuoteLoading(false); });
    }, 350);
    return () => { active = false; clearTimeout(timer); };
  }, [product?._id, configuration]);

  useEffect(() => {
    let active = true;
    catalogApi.reviews(slug).then((res) => { if (active) setReviews(Array.isArray(res) ? res : []); }).catch(() => {});
    return () => { active = false; };
  }, [slug]);

  const wishlistItems = Array.isArray(wishlistState) ? wishlistState : wishlistState?.data || [];
  const saved = wishlistItems.some((item) => String(item?.productId?._id || item?.productId) === String(product?._id));

  const add = async (buyNow = false) => {
    if (!product) return;
    setAdding(true);
    try {
      await dispatch(addToCart({ productId: product._id, configuration, quantity })).unwrap();
      dispatch(toast({ message: `${product.title} added to your bag.` }));
      if (buyNow) {
        dispatch(closeCartDrawer());
        navigate('/checkout');
      }
    } catch (e) {
      dispatch(toast({ type: 'error', message: errorMessage(e) }));
    } finally { setAdding(false); }
  };

  const save = async () => {
    try {
      const res = await dispatch(toggleWishlist(product._id)).unwrap();
      const added = res?.data?.added ?? res?.added;
      dispatch(toast({ message: added ? 'Saved to your wishlist.' : 'Removed from your wishlist.' }));
    } catch {
      dispatch(toast({ type: 'error', message: 'Please sign in to save items to your wishlist.' }));
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (reviewForm.title.trim().length < 3 || reviewForm.body.trim().length < 10) {
      dispatch(toast({ type: 'error', message: 'Add a title (3+ characters) and a review (10+ characters).' }));
      return;
    }
    setReviewSending(true);
    try {
      await userApi.createReview({ productId: product._id, rating: Number(reviewForm.rating), title: reviewForm.title.trim(), body: reviewForm.body.trim() });
      dispatch(toast({ message: 'Thank you — your review is awaiting approval.' }));
      setReviewForm({ rating: 5, title: '', body: '' });
      const res = await catalogApi.reviews(slug);
      setReviews(Array.isArray(res) ? res : []);
    } catch (e) {
      dispatch(toast({ type: 'error', message: errorMessage(e) }));
    } finally { setReviewSending(false); }
  };

  if (loading) {
    return (
      <div className="container-aurelia grid gap-10 py-14 lg:grid-cols-2">
        <Skeleton className="aspect-[4/5] w-full" />
        <div className="space-y-5 py-10"><Skeleton className="h-4 w-40" /><Skeleton className="h-12 w-3/4" /><Skeleton className="h-6 w-1/3" /><Skeleton className="h-24 w-full" /><Skeleton className="h-12 w-full" /></div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container-aurelia py-20">
        <EmptyState title="This piece isn't available" description={error || 'We could not find that product.'} action={<Link to="/shop" className="btn-primary">Browse the collection</Link>} />
      </div>
    );
  }

  const category = product.categoryIds?.[0];
  const breadcrumbs = category ? [{ label: category.name, to: `/c/${category.slug}` }, { label: product.title }] : [{ label: product.title }];
  const price = quote?.unitPriceMinor ?? product.basePriceMinor;
  const currency = quote?.currency || product.currency;
  const delivery = product.madeToOrder ? `${product.leadTimeDays || 7} business days` : '2–4 business days';
  const specs = [
    product.weightGrams && [`Weight`, `${product.weightGrams} grams`],
    product.dimensions && ['Dimensions', product.dimensions],
    product.metalIds?.length && ['Metal', product.metalIds.map((m) => m.name).join(', ')],
    product.gemstoneIds?.length && ['Gemstone', product.gemstoneIds.map((g) => g.name).join(', ')],
    product.occasion?.length && ['Occasion', product.occasion.join(', ')],
    product.collectionIds?.length && ['Collection', product.collectionIds.map((c) => c.name).join(', ')],
  ].filter(Boolean);

  return (
    <>
      <SEO
        title={product.title}
        description={product.description}
        path={`/p/${product.slug}`}
        image={product.images?.[0]?.url}
        type="product"
        jsonLd={[productJsonLd(product), breadcrumbJsonLd(breadcrumbs)]}
      />
      <div className="container-aurelia pb-32 pt-8 sm:pt-12 lg:pb-20">
        <Breadcrumbs items={breadcrumbs} />
        <div className="mt-8 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <Gallery product={product} onVideo={(url) => setVideoOpen(url)} />

          <div className="lg:py-2">
            <div className="flex flex-wrap items-center gap-3">
              {product.isNewArrival && <Badge tone="dark">New arrival</Badge>}
              {product.compareAtPriceMinor > product.basePriceMinor && <Badge>Sale</Badge>}
              {product.isPersonalizable && <Badge tone="light">Personalisable</Badge>}
              {product.madeToOrder && <Badge tone="green">Made to order</Badge>}
            </div>
            <h1 className="mt-5 text-4xl leading-tight sm:text-5xl">{product.title}</h1>
            <div className="mt-4 flex flex-wrap items-center gap-5 text-xs text-muted">
              <span>SKU {product.sku}</span>
              {product.ratingCount > 0 && <Rating value={product.ratingAvg} count={product.ratingCount} />}
            </div>
            <p className="mt-5 text-sm leading-8 text-muted">{product.description}</p>
            <div className="mt-8 border-y border-line py-7">
              <Configurator product={product} optionSets={data.optionSets} configuration={configuration} onChange={setConfiguration} quote={quote} quoteLoading={quoteLoading} />
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <div><span className="label">Quantity</span><QuantityStepper value={quantity} onChange={setQuantity} /></div>
              <Button onClick={() => add(false)} loading={adding} className="mt-5 flex-1 sm:flex-none"><ShoppingBag className="h-4 w-4" /> Add to bag</Button>
              <Button variant="outline" onClick={() => add(true)} loading={adding} className="mt-5 flex-1 sm:flex-none">Buy now <ArrowRight className="h-4 w-4" /></Button>
            </div>
            <button type="button" onClick={save} className={cx('mt-6 inline-flex items-center gap-2 text-sm hover:text-gold-dark', saved && 'text-gold-dark')}>
              <Heart className={cx('h-4 w-4', saved && 'fill-gold text-gold')} /> {saved ? 'Saved to wishlist' : 'Save to wishlist'}
            </button>

            <div className="mt-9 grid gap-4 border-t border-line pt-7 sm:grid-cols-2">
              <p className="flex items-start gap-3 text-sm text-muted"><Truck className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><span><span className="block text-ink">Estimated delivery</span>{delivery}. {DELIVERY_NOTE}</span></p>
              <p className="flex items-start gap-3 text-sm text-muted"><RotateCcw className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><span><span className="block text-ink">Returns</span>30-day returns on unworn, non-personalised pieces. Personalised pieces are final sale unless damaged or incorrect.</span></p>
              <p className="flex items-start gap-3 text-sm text-muted"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><span><span className="block text-ink">Certified & insured</span>Stones over 0.30 ct include an independent laboratory certificate.</span></p>
              <p className="flex items-start gap-3 text-sm text-muted"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-gold" /><span><span className="block text-ink">Concierge help</span><Link to="/contact" className="link-underline text-ink">Talk to an expert</Link> before you choose.</span></p>
            </div>
          </div>
        </div>

        <section className="mt-16 lg:mt-24">
          <Accordion items={[
            {
              title: 'Details & story',
              content: <div className="space-y-4"><p>{product.description}</p>{product.story && <p>{product.story}</p>}</div>,
            },
            {
              title: 'Specifications',
              content: specs.length ? (
                <dl className="grid gap-3 sm:grid-cols-2">
                  <div><dt className="font-medium text-ink">SKU</dt><dd>{product.sku}</dd></div>
                  {specs.map(([label, value]) => <div key={label}><dt className="font-medium text-ink">{label}</dt><dd>{value}</dd></div>)}
                </dl>
              ) : <p>Specifications are available on request from our concierge.</p>,
            },
            { title: 'Shipping & returns', content: <p>Ready-to-ship pieces are dispatched in 2–4 business days. Made-to-order pieces take {product.leadTimeDays || 7} business days. Returns are accepted within 30 days on unworn, non-personalised pieces. <Link to="/shipping" className="link-underline text-ink">Read our shipping policy</Link>.</p> },
          ]} />
        </section>

        <section className="mt-16 lg:mt-24">
          <SectionHeading eyebrow="Client notes" title="Reviews" description={product.ratingCount ? `${product.ratingCount} verified ratings` : 'Be the first to share your experience.'} />
          {reviews.length ? (
            <div className="grid gap-5 md:grid-cols-2">
              {reviews.map((review) => (
                <article key={review._id} className="surface p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="font-medium">{review.title || 'A note from a client'}</p>
                    <span className="inline-flex items-center gap-1 text-xs text-gold"><Star className="h-3.5 w-3.5 fill-gold" /> {review.rating}/5</span>
                  </div>
                  <p className="mt-3 text-sm leading-7 text-muted">{review.body}</p>
                  <p className="mt-4 text-xs text-muted">{new Date(review.createdAt).toLocaleDateString()}</p>
                </article>
              ))}
            </div>
          ) : <p className="text-sm text-muted">No approved reviews yet.</p>}

          <div className="mt-8 max-w-2xl border-t border-line pt-8">
            {user ? (
              <form onSubmit={submitReview}>
                <p className="eyebrow mb-5">Write a review</p>
                <div className="grid gap-5 sm:grid-cols-[140px_1fr]">
                  <Field label="Rating" required>
                    <Select value={reviewForm.rating} onChange={(e) => setReviewForm((f) => ({ ...f, rating: e.target.value }))}>
                      {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}
                    </Select>
                  </Field>
                  <Field label="Title" required><Input value={reviewForm.title} maxLength={120} onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))} placeholder="Sum up your experience" required /></Field>
                </div>
                <div className="mt-5"><Field label="Your review" required><Textarea rows={4} value={reviewForm.body} maxLength={2000} onChange={(e) => setReviewForm((f) => ({ ...f, body: e.target.value }))} placeholder="Tell us about the piece and your experience" required /></Field></div>
                <p className="mt-2 text-xs text-muted">Reviews are published after approval.</p>
                <Button type="submit" loading={reviewSending} className="mt-5">Submit review</Button>
              </form>
            ) : (
              <p className="text-sm text-muted"><Link to="/login" state={{ from: `/p/${product.slug}` }} className="link-underline text-ink">Sign in</Link> to leave a review.</p>
            )}
          </div>
        </section>

        {data.related?.length > 0 && (
          <section className="mt-16 lg:mt-24">
            <SectionHeading eyebrow="You may also love" title="Pairs beautifully with" />
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
              {data.related.slice(0, 4).map((item) => <ProductCard key={item._id} product={item} onQuickView={setQuickView} />)}
            </div>
          </section>
        )}

        {recent.filter((item) => item.slug !== product.slug).length > 0 && (
          <section className="mt-16 lg:mt-24 border-t border-line pt-10">
            <p className="eyebrow mb-5">Recently viewed</p>
            <div className="flex gap-4 overflow-x-auto pb-2">
              {recent.filter((item) => item.slug !== product.slug).slice(0, 8).map((item) => (
                <Link key={item.slug} to={`/p/${item.slug}`} className="w-28 shrink-0">
                  <div className="aspect-[4/5] bg-ivory">{item.image && <img src={item.image} alt="" loading="lazy" className="h-full w-full object-cover" />}</div>
                  <p className="mt-2 line-clamp-2 text-xs leading-4">{item.title}</p>
                  <p className="mt-1 text-xs text-muted">{formatMoney(item.basePriceMinor, item.currency)}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 py-3 shadow-float backdrop-blur lg:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1"><p className="truncate text-xs">{product.title}</p><Price minor={price} currency={currency} className="text-sm" /></div>
          <Button onClick={() => add(false)} loading={adding} className="px-5 py-3">Add to bag</Button>
        </div>
      </div>

      <Modal open={Boolean(videoOpen)} onClose={() => setVideoOpen(false)} title={`${product.title} — film`} size="lg">
        {videoOpen && <video src={videoOpen} controls autoPlay playsInline className="w-full bg-ink" />}
      </Modal>
      {quickView && <QuickView product={quickView} onClose={() => setQuickView(null)} />}
    </>
  );
}
