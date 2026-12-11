import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowLeft, ArrowRight, Check, Gem, HeartHandshake, Mail, MessageCircle,
  ShieldCheck, Sparkles, Truck,
} from 'lucide-react';
import { catalogApi } from '../api/endpoints.js';
import { toast } from '../store/uiSlice.js';
import { cx } from '../utils/format.js';
import { Button, EmptyState, Reveal, SectionHeading, Skeleton } from '../components/ui.jsx';
import { ProductCard } from '../components/ProductCard.jsx';
import { QuickView } from '../components/QuickView.jsx';
import { SEO } from '../components/SEO.jsx';

const FALLBACK_SLIDES = [{
  eyebrow: 'The House of Devartsnjewels',
  title: 'Heirlooms, made personal',
  subtitle: 'Hand-finished fine jewellery, crafted to carry your story forward.',
  ctaLabel: 'Explore the collection',
  ctaHref: '/shop',
}];

const STORY_FALLBACK = {
  heading: 'Made slowly. Worn forever.',
  body: 'Every Devartsnjewels piece begins with a sketch and ends in the hands of a master craftsperson. We work in small batches so that every detail — from the setting to the final polish — feels entirely your own.',
  image: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=1200&q=85',
};

const TESTIMONIAL_FALLBACK = [
  { name: 'Ananya R.', location: 'Mumbai', quote: 'The attention to detail was extraordinary. My ring feels like it was made only for me.' },
  { name: 'Meera S.', location: 'Bengaluru', quote: 'I chose the stone, the setting and the engraving. The result was more beautiful than I imagined.' },
  { name: 'Rohan K.', location: 'Delhi', quote: 'Discreet, premium and genuinely personal. The whole experience felt considered.' },
];

const OCCASIONS = [
  { label: 'Everyday', caption: 'Little luxuries for ordinary days', image: 'photo-1611652022419-a9419f74343d' },
  { label: 'Gift', caption: 'Thoughtful, personal giving', image: 'photo-1607962837359-5e7e89f86776' },
  { label: 'Wedding', caption: 'Pieces for the forever moment', image: 'photo-1598560917505-59a3ad559071' },
  { label: 'Engagement', caption: 'A promise, beautifully set', image: 'photo-1605100804763-247f67b3557e' },
];

const imageUrl = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=80`;

function HeroBanner({ slides }) {
  const [index, setIndex] = useState(0);
  const count = slides.length;

  useEffect(() => {
    if (count <= 1) return undefined;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), 6500);
    return () => clearInterval(timer);
  }, [count]);

  const active = slides[index % count];
  const go = (direction) => setIndex((i) => (i + direction + count) % count);
  const ctaHref = active?.ctaHref || '/shop';
  const isExternal = /^https?:\/\//i.test(ctaHref);

  return (
    <section className="relative isolate overflow-hidden bg-ivory" aria-label="Featured collections">
      <div className="grid min-h-[520px] lg:min-h-[640px] lg:grid-cols-2">
        <div className="order-2 flex flex-col justify-center px-5 py-16 sm:px-8 lg:order-1 lg:px-12 xl:px-20">
          <div key={index} className="animate-fadeUp">
            {active?.eyebrow && <p className="eyebrow mb-5">{active.eyebrow}</p>}
            <h1 className="max-w-xl text-5xl leading-[1.02] sm:text-6xl lg:text-[68px]">{active?.title}</h1>
            {active?.subtitle && <p className="mt-6 max-w-md text-sm leading-7 text-muted sm:text-base">{active.subtitle}</p>}
            <div className="mt-9 flex flex-wrap items-center gap-4">
              {isExternal ? (
                <a href={ctaHref} target="_blank" rel="noreferrer" className="btn-primary">{active.ctaLabel || 'Discover more'} <ArrowRight className="h-4 w-4" /></a>
              ) : (
                <Link to={ctaHref} className="btn-primary">{active.ctaLabel || 'Discover more'} <ArrowRight className="h-4 w-4" /></Link>
              )}
              <Link to="/about" className="link-underline text-xs font-semibold uppercase tracking-[0.16em]">Our story</Link>
            </div>
          </div>
          {count > 1 && (
            <div className="mt-12 flex items-center gap-4">
              <button onClick={() => go(-1)} aria-label="Previous slide" className="grid h-10 w-10 place-items-center border border-line hover:border-gold"><ArrowLeft className="h-4 w-4" /></button>
              <div className="flex gap-2">
                {slides.map((slide, i) => (
                  <button key={slide._id || i} onClick={() => setIndex(i)} aria-label={`Show slide ${i + 1}`} aria-current={i === index} className={cx('h-1.5 transition-all', i === index ? 'w-8 bg-gold' : 'w-4 bg-line hover:bg-gold-light')} />
                ))}
              </div>
              <button onClick={() => go(1)} aria-label="Next slide" className="grid h-10 w-10 place-items-center border border-line hover:border-gold"><ArrowRight className="h-4 w-4" /></button>
            </div>
          )}
        </div>
        <div className="relative order-1 min-h-[340px] bg-[#EEE6DA] lg:order-2 lg:min-h-full">
          <picture>
            {active?.mobileImage && <source media="(max-width: 640px)" srcSet={active.mobileImage} />}
            <img
              key={active?.image || active?.title}
              src={active?.image || imageUrl('photo-1515562141207-7a88fb7ce338')}
              alt={active?.alt || active?.title || 'Fine jewellery from Devartsnjewels'}
              className="absolute inset-0 h-full w-full animate-fadeUp object-cover"
            />
          </picture>
          <div className="absolute bottom-6 right-6 hidden bg-white/90 px-5 py-4 text-[10px] uppercase tracking-[0.2em] text-ink backdrop-blur sm:block">Hand finished · Made personal</div>
        </div>
      </div>
    </section>
  );
}

function ProductRow({ title, eyebrow, description, products, loading, linkTo }) {
  const [quickView, setQuickView] = useState(null);
  return (
    <section className="container-aurelia py-16 sm:py-24">
      <Reveal>
        <SectionHeading
          eyebrow={eyebrow}
          title={title}
          description={description}
          action={<Link to={linkTo} className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-gold-dark hover:gap-3 transition-all">View all <ArrowRight className="h-4 w-4" /></Link>}
        />
      </Reveal>
      {loading ? (
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i}><Skeleton className="aspect-[4/5] w-full" /><Skeleton className="mt-5 h-5 w-3/4" /><Skeleton className="mt-3 h-4 w-1/3" /></div>)}
        </div>
      ) : products.length ? (
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
          {products.map((product) => <ProductCard key={product._id} product={product} onQuickView={setQuickView} />)}
        </div>
      ) : (
        <EmptyState icon={Gem} title="Nothing here just yet" description="Our atelier is preparing this edit. Explore the full collection in the meantime." action={<Link to="/shop" className="btn-outline">Browse all jewellery</Link>} />
      )}
      {quickView && <QuickView product={quickView} onClose={() => setQuickView(null)} />}
    </section>
  );
}

export default function Home() {
  const dispatch = useDispatch();
  const nav = useSelector((s) => s.catalog.nav);
  const settings = useSelector((s) => s.catalog.settings);
  const [banners, setBanners] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [arrivals, setArrivals] = useState([]);
  const [personalised, setPersonalised] = useState([]);
  const [chitrkari, setChitrkari] = useState([]);
  const [gemstones, setGemstones] = useState([]);
  const [categories, setCategories] = useState([]);
  const [story, setStory] = useState(STORY_FALLBACK);
  const [testimonials, setTestimonials] = useState(TESTIMONIAL_FALLBACK);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [email, setEmail] = useState('');
  const [newsletterMessage, setNewsletterMessage] = useState('');

  useEffect(() => {
    let active = true;
    catalogApi.banners('hero').then((res) => { if (active) setBanners(Array.isArray(res) ? res : []); }).catch(() => {});
    catalogApi.gemstones().then((res) => { if (active) setGemstones(Array.isArray(res) ? res : []); }).catch(() => {});
    if (!nav?.menu?.length) catalogApi.categories().then((res) => { if (active) setCategories(Array.isArray(res) ? res.slice(0, 6) : []); }).catch(() => {});
    Promise.allSettled([
      catalogApi.products({ featured: 'true', limit: 8 }),
      catalogApi.products({ newArrival: 'true', limit: 8 }),
      catalogApi.products({ personalised: 'true', limit: 4 }),
      catalogApi.products({ collection: 'chitrkari', limit: 8 }),
    ]).then((results) => {
      if (!active) return;
      setFeatured(results[0].status === 'fulfilled' && Array.isArray(results[0].value) ? results[0].value : []);
      setArrivals(results[1].status === 'fulfilled' && Array.isArray(results[1].value) ? results[1].value : []);
      setPersonalised(results[2].status === 'fulfilled' && Array.isArray(results[2].value) ? results[2].value : []);
      setChitrkari(results[3].status === 'fulfilled' && Array.isArray(results[3].value) ? results[3].value : []);
      setLoadingProducts(false);
    });
    catalogApi.content('home-story').then((res) => { if (active && res?.blocks) setStory({ ...STORY_FALLBACK, ...res.blocks }); }).catch(() => {});
    catalogApi.content('testimonials').then((res) => {
      if (!active) return;
      const blocks = res?.blocks;
      const items = Array.isArray(blocks) ? blocks : blocks?.items;
      if (Array.isArray(items) && items.length) setTestimonials(items);
    }).catch(() => {});
    return () => { active = false; };
  }, [nav?.menu?.length]);

  const slides = useMemo(() => (banners.length ? banners : FALLBACK_SLIDES), [banners]);
  const categoryCards = (nav?.menu?.length ? nav.menu : categories).slice(0, 6);
  const birthstones = gemstones.filter((g) => g.birthMonth);

  const subscribe = (e) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setNewsletterMessage('Please enter a valid email address.');
      dispatch(toast({ type: 'error', message: 'Please enter a valid email address.' }));
      return;
    }
    // No newsletter service is connected in this build; keep the address locally only.
    localStorage.setItem('aurelia_newsletter_email', email.trim());
    setNewsletterMessage(`Saved ${email.trim()} in this browser. Newsletter delivery is not connected yet.`);
    dispatch(toast({ type: 'success', message: 'Email saved locally. Thank you!' }));
    setEmail('');
  };

  return (
    <>
      <SEO title="Fine jewellery, made personal" description="Discover hand-finished rings, earrings, necklaces and personalised gifts from Devartsnjewels." path="/" />
      <HeroBanner slides={slides} />

      <section className="border-y border-line bg-white">
        <div className="container-aurelia grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
          {[
            [Sparkles, 'Hand-finished', 'Finished by master hands'],
            [Gem, 'Ethically sourced', 'Every stone traceable'],
            [Truck, 'Insured delivery', 'Discreet and tracked'],
            [HeartHandshake, 'Personal concierge', 'Guidance at every step'],
          ].map(([Icon, title, text]) => (
            <div key={title} className="flex items-center gap-3">
              <Icon className="h-6 w-6 shrink-0 text-gold" strokeWidth={1.3} />
              <div><p className="text-sm font-medium">{title}</p><p className="text-xs text-muted">{text}</p></div>
            </div>
          ))}
        </div>
      </section>

      <ProductRow eyebrow="Most loved" title="The pieces you keep coming back to" description="Signature designs, chosen by you again and again." products={featured} loading={loadingProducts} linkTo="/shop?sort=popular" />

      <section className="bg-white py-16 sm:py-24">
        <div className="container-aurelia">
          <Reveal><SectionHeading eyebrow="Shop by category" title="Find your kind of beautiful" description="From everyday favourites to heirloom pieces, begin with what feels like you." /></Reveal>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {categoryCards.map((category) => (
              <Link key={category._id || category.slug} to={`/c/${category.slug}`} className="group block">
                <div className="relative aspect-[4/5] overflow-hidden bg-ivory">
                  {category.image ? <img src={category.image} alt="" loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" /> : <div className="grid h-full place-items-center bg-gradient-to-br from-[#F3EDE4] to-[#E8DCC7]"><Gem className="h-9 w-9 text-gold/70" strokeWidth={1} /></div>}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 to-transparent p-4 pt-10"><p className="font-display text-xl text-white">{category.name}</p></div>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-8 text-center"><Link to="/shop" className="btn-outline">View all jewellery</Link></div>
        </div>
      </section>

      <ProductRow eyebrow="Just arrived" title="New from the atelier" description="Freshly finished pieces, ready to become part of your story." products={arrivals} loading={loadingProducts} linkTo="/shop?sort=newest" />

      <section className="bg-[#1C1917] py-16 text-white sm:py-24">
        <div className="container-aurelia">
          <div className="grid items-end gap-8 lg:grid-cols-[1.1fr_.9fr]">
            <Reveal>
              <p className="eyebrow mb-4 !text-gold-light">The artist’s hand</p>
              <h2 className="text-4xl leading-tight text-white sm:text-5xl">Chitrkari — art that tells a story</h2>
              <p className="mt-5 max-w-2xl text-sm leading-8 text-white/75">Beyond jewellery, Devartsnjewels celebrates the timeless Indian craft of Chitrkari. Each hand-painted work is created by our artists with patience, fine detail and soul — a collectible piece of culture for your home or a meaningful gift.</p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link to="/collection/chitrkari" className="btn-primary !bg-gold !text-ink hover:!bg-gold-light">Explore Chitrkari <ArrowRight className="h-4 w-4" /></Link>
                <Link to="/c/chitrkari" className="btn-outline !border-white/30 !text-white hover:!bg-white hover:!text-ink">View all artworks</Link>
              </div>
            </Reveal>
            <Reveal>
              <div className="grid grid-cols-3 gap-3">
                {['/uploads/aurelia/products/chitrkari-01.jpeg','/uploads/aurelia/products/chitrkari-08.jpeg','/uploads/aurelia/products/chitrkari-13.jpeg'].map((src, i) => (
                  <div key={src} className={cx('overflow-hidden bg-white/5', i === 1 ? 'aspect-[3/5]' : 'aspect-[3/4] mt-8')}>
                    <img src={src} alt="Art Work by Devartsnjewels" loading="lazy" className="h-full w-full object-cover opacity-90 transition duration-700 hover:scale-105 hover:opacity-100" />
                  </div>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <ProductRow eyebrow="The Art Work edit" title="Hand-painted by our artists" description="Original artworks rooted in tradition, made to be treasured." products={chitrkari} loading={loadingProducts} linkTo="/collection/chitrkari" />

      <section className="container-aurelia py-16 sm:py-24">
        <Reveal><SectionHeading eyebrow="Born of colour" title="Shop by gemstone" description="Each stone has a character of its own — discover the one that speaks to you." /></Reveal>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {gemstones.slice(0, 6).map((gem) => (
            <Link key={gem._id} to={`/shop?gemstone=${encodeURIComponent(gem.slug)}`} className="group surface flex items-center gap-4 p-4 transition hover:border-gold">
              <span className="h-11 w-11 shrink-0 rounded-full border border-line" style={{ backgroundColor: gem.colorHex || gem.color || '#D8BD8A' }} />
              <span><span className="block font-display text-lg leading-tight group-hover:text-gold-dark">{gem.name}</span><span className="text-[11px] text-muted">{gem.birthMonth ? `${gem.birthMonth} birthstone` : gem.type || 'Fine stone'}</span></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-[#F3EDE4] py-16 sm:py-24">
        <div className="container-aurelia">
          <Reveal><SectionHeading eyebrow="Made for the moment" title="Jewellery for every occasion" description="Considered pieces for the everyday and the unforgettable." align="center" /></Reveal>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {OCCASIONS.map((occasion) => (
              <Link key={occasion.label} to={`/shop?occasion=${encodeURIComponent(occasion.label)}`} className="group relative block aspect-[3/4] overflow-hidden bg-ink">
                <img src={imageUrl(occasion.image)} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-ink/80 via-transparent to-transparent p-6">
                  <p className="font-display text-3xl text-white">{occasion.label}</p>
                  <p className="mt-1 text-xs text-white/80">{occasion.caption}</p>
                  <span className="mt-4 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-white">Explore <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" /></span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container-aurelia py-16 sm:py-24">
        <Reveal><SectionHeading eyebrow="A personal talisman" title="A stone for every month" description="Birthstones make a gift deeply personal. Choose a month to begin." /></Reveal>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {(birthstones.length ? birthstones : gemstones.slice(0, 6)).map((gem) => (
            <Link key={gem._id} to={`/search?q=${encodeURIComponent(gem.name)}`} className="surface group flex items-center justify-between gap-3 p-4 transition hover:border-gold">
              <span><span className="block text-[10px] uppercase tracking-[0.16em] text-gold-dark">{gem.birthMonth}</span><span className="mt-1 block font-display text-lg">{gem.name}</span></span>
              <ArrowRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-white py-16 sm:py-24">
        <div className="container-aurelia grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <div className="aspect-[4/5] overflow-hidden bg-ivory">
              {(typeof story.image === 'string' ? story.image : story.image?.url) && <img src={typeof story.image === 'string' ? story.image : story.image.url} alt="Inside the Devartsnjewels studio" loading="lazy" className="h-full w-full object-cover" />}
            </div>
          </Reveal>
          <Reveal>
            <p className="eyebrow mb-4">Our craft</p>
            <h2 className="text-4xl leading-tight sm:text-5xl">{story.heading || 'Fourteen hands. One perfect piece.'}</h2>
            <p className="mt-6 max-w-lg text-sm leading-8 text-muted">{story.body}</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/about" className="btn-primary">Read our story <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/contact" className="btn-outline">Talk to us</Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-6 border-t border-line pt-6 text-xs text-muted">
              <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-gold" /> Small-batch making</span>
              <span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-gold" /> Certified stones</span>
            </div>
          </Reveal>
        </div>
      </section>

      <ProductRow eyebrow="Yours, truly" title="Personalised, just for you" description="Engravings, initials and chosen stones — pieces with your name on them." products={personalised} loading={loadingProducts} linkTo="/shop?personalised=true" />

      <section className="container-aurelia py-16 sm:py-24">
        <Reveal><SectionHeading eyebrow="Kind words" title="Stories from our clients" description="The notes that make this work feel worthwhile." align="center" /></Reveal>
        <div className="grid gap-5 md:grid-cols-3">
          {testimonials.slice(0, 6).map((item, i) => (
            <figure key={`${item.name}-${i}`} className="surface flex flex-col p-7">
              <Gem className="mb-5 h-6 w-6 text-gold" strokeWidth={1.2} />
              <blockquote className="flex-1 font-display text-xl leading-8">“{item.quote}”</blockquote>
              <figcaption className="mt-6 text-xs uppercase tracking-[0.14em] text-muted">{item.name}{item.location && ` · ${item.location}`}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-white">
        <div className="container-aurelia grid gap-10 py-16 lg:grid-cols-[1fr_1.1fr]">
          <Reveal>
            <p className="eyebrow mb-3">Stay close</p>
            <h2 className="text-3xl sm:text-4xl">Letters from the atelier</h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-muted">New collections, gemstone stories and making notes. Enter your email to save it in this browser for future updates.</p>
            <p className="mt-4 inline-flex items-center gap-2 text-xs text-muted"><Mail className="h-4 w-4 text-gold" /> No newsletter service is connected yet — nothing is sent or shared.</p>
          </Reveal>
          <Reveal>
            <form onSubmit={subscribe} className="flex flex-col gap-3 sm:flex-row">
              <label htmlFor="newsletter-email" className="sr-only">Email address</label>
              <input id="newsletter-email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setNewsletterMessage(''); }} placeholder="your@email.com" className="field flex-1" required />
              <Button type="submit" variant="gold">Save email</Button>
            </form>
            {newsletterMessage && <p className="mt-3 text-xs text-muted" role="status">{newsletterMessage}</p>}
            <p className="mt-6 flex items-center gap-2 text-xs text-muted">
              <ShieldCheck className="h-4 w-4 text-gold" /> Need a hand choosing?
              <Link to="/contact" className="link-underline text-ink">Contact our concierge</Link>
              {settings?.whatsappNumber && <a href={`https://wa.me/${settings.whatsappNumber}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-ink hover:text-gold-dark"><MessageCircle className="h-3.5 w-3.5" /> WhatsApp</a>}
            </p>
          </Reveal>
        </div>
      </section>
    </>
  );
}
