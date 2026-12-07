import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowRight, Mail, MessageCircle, Phone } from 'lucide-react';
import { catalogApi } from '../api/endpoints.js';
import { Accordion, Breadcrumbs, EmptyState, Skeleton } from '../components/ui.jsx';
import { SEO } from '../components/SEO.jsx';

const FALLBACKS = {
  about: {
    title: 'Our story',
    blocks: {
      heading: 'Quiet luxury, thoughtfully made',
      body: 'Devartsnjewels was founded on a simple belief: fine jewellery should feel personal, not mass-produced. We work in small batches, choose every stone with care and finish each piece by hand.',
      items: [
        { heading: 'Considered materials', body: 'We use responsibly sourced metals and gemstones, and certify stones over 0.30 ct independently.' },
        { heading: 'Made by hands', body: 'Fourteen pairs of skilled hands touch each piece before it leaves our atelier.' },
        { heading: 'Made personal', body: 'Engraving, chosen stones and adjustable settings make every piece uniquely yours.' },
      ],
    },
  },
  contact: {
    title: 'Contact us',
    blocks: {
      heading: 'We are here to help',
      body: 'Our concierge is available Monday to Saturday, 10am – 7pm IST. Reach out by email or WhatsApp and we will get back to you as soon as we can.',
    },
  },
  faq: {
    title: 'Frequently asked questions',
    blocks: {
      items: [
        { q: 'How long does delivery take?', a: 'Ready-to-ship pieces dispatch in 2–4 business days. Made-to-order pieces take 10–15 business days.' },
        { q: 'Can I return a personalised piece?', a: 'Personalised pieces can be returned only if they arrive damaged or incorrect.' },
        { q: 'Do you provide certification?', a: 'Yes, all diamonds and gemstones over 0.30 ct are accompanied by an independent laboratory certificate.' },
      ],
    },
  },
  shipping: {
    title: 'Shipping & delivery',
    blocks: {
      heading: 'Delivery, handled with care',
      body: 'Every order is packed discreetly and shipped insured with tracking. Ready-to-ship pieces leave the atelier within 2–4 business days; made-to-order pieces take longer as noted on each product page.',
      items: [
        { heading: 'Tracking', body: 'You will receive tracking details by email as soon as your parcel is dispatched.' },
        { heading: 'Complimentary shipping', body: 'Shipping is complimentary on orders above the threshold shown at checkout.' },
      ],
    },
  },
  'returns-policy': {
    title: 'Returns & refunds',
    blocks: {
      heading: 'Returns made simple',
      body: 'Unworn, non-personalised pieces may be returned within 30 days of delivery. Personalised pieces can only be returned if damaged or incorrect. To begin, sign in and open a return request from your order details.',
      items: [
        { heading: 'Condition', body: 'Please return pieces in their original packaging with certificates and documentation.' },
        { heading: 'Refunds', body: 'Approved refunds are processed to the original payment method after inspection.' },
      ],
    },
  },
  privacy: {
    title: 'Privacy policy',
    blocks: {
      heading: 'Your details, respected',
      body: 'We collect only the information needed to fulfil orders, provide support and improve your experience. We never sell personal information. Payment details are handled securely by our payment provider.',
    },
  },
  terms: {
    title: 'Terms of service',
    blocks: {
      heading: 'Terms of use',
      body: 'Prices are shown in the store currency and may change without notice. Orders are confirmed once payment is verified or cash-on-delivery is accepted. Product descriptions and imagery are provided for guidance.',
    },
  },
};

const titleCase = (slug) => slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export default function ContentPage() {
  const { page, key } = useParams();
  const slug = (key || page || '').toLowerCase();
  const settings = useSelector((s) => s.catalog.settings) || {};
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    catalogApi.content(slug).then((res) => { if (active) { setContent(res?.data || null); setLoading(false); } }).catch(() => { if (active) { setContent(null); setLoading(false); } });
    return () => { active = false; };
  }, [slug]);

  const source = content || FALLBACKS[slug];
  const title = source?.title || titleCase(slug);
  const blocks = Array.isArray(source?.blocks) ? source.blocks : source?.blocks ? [source.blocks] : [];
  const faqItems = blocks.flatMap((block) => (Array.isArray(block.items) ? block.items : []));
  const faqs = faqItems.filter((item) => item?.q && item?.a);
  const features = faqItems.filter((item) => item?.heading && item?.body);
  const quotes = faqItems.filter((item) => item?.quote);

  if (loading) return <div className="container-aurelia space-y-5 py-16"><Skeleton className="h-10 w-72" /><Skeleton className="h-5 w-48" /><Skeleton className="h-40 w-full" /></div>;

  if (!source) {
    return (
      <div className="container-aurelia py-20">
        <EmptyState title="This page isn't here" description="We couldn't find the page you were looking for." action={<Link to="/shop" className="btn-primary">Explore the collection</Link>} />
      </div>
    );
  }

  return (
    <>
      <SEO title={title} description={blocks.find((b) => b.body)?.body || `${title} — Devartsnjewels`} path={key ? `/content/${slug}` : `/${slug}`} />
      <div className="container-aurelia py-10 sm:py-14">
        <Breadcrumbs items={[{ label: title }]} />
        <header className="mt-8 max-w-3xl border-b border-line pb-10">
          <p className="eyebrow mb-4">Devartsnjewels</p>
          <h1 className="text-5xl leading-tight sm:text-6xl">{title}</h1>
        </header>

        <div className="mt-10 space-y-16">
          {blocks.filter((block) => block.heading || block.body || block.image).map((block, i) => {
            const hasBody = Boolean(block.heading || block.body);
            return (
              <section key={i} className={hasBody && block.image ? 'grid items-center gap-10 lg:grid-cols-2' : ''}>
                {hasBody && (
                  <div>
                    {block.heading && <h2 className="text-3xl sm:text-4xl">{block.heading}</h2>}
                    {block.body && <p className="mt-5 max-w-2xl whitespace-pre-line text-sm leading-8 text-muted">{block.body}</p>}
                  </div>
                )}
                {block.image && <img src={block.image} alt="" loading="lazy" className={hasBody ? 'aspect-[4/3] w-full object-cover' : 'w-full'} />}
              </section>
            );
          })}

          {features.length > 0 && (
            <section className="grid gap-5 md:grid-cols-3">
              {features.map((item, i) => <article key={i} className="surface p-7"><h3 className="text-xl">{item.heading}</h3><p className="mt-3 text-sm leading-7 text-muted">{item.body}</p></article>)}
            </section>
          )}

          {faqs.length > 0 && (
            <section className="max-w-3xl">
              <h2 className="mb-6 text-3xl">Questions & answers</h2>
              <Accordion items={faqs.map((item) => ({ title: item.q, content: item.a }))} />
            </section>
          )}

          {quotes.length > 0 && (
            <section className="grid gap-5 md:grid-cols-3">
              {quotes.map((item, i) => <figure key={i} className="surface p-7"><blockquote className="font-display text-xl leading-8">“{item.quote}”</blockquote><figcaption className="mt-5 text-xs uppercase tracking-[0.14em] text-muted">{item.name}{item.location && ` · ${item.location}`}</figcaption></figure>)}
            </section>
          )}

          {slug === 'contact' && (
            <section className="grid gap-6 border-t border-line pt-12 sm:grid-cols-3">
              <a href="mailto:concierge@devartsnjewels.example" className="surface flex items-start gap-4 p-6 transition hover:border-gold">
                <Mail className="h-5 w-5 shrink-0 text-gold" />
                <span><span className="block text-sm font-medium">Email concierge</span><span className="mt-1 block text-xs text-muted">concierge@devartsnjewels.example</span></span>
              </a>
              {settings.whatsappNumber && (
                <a href={`https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent('Hello Devartsnjewels, I have a question.')}`} target="_blank" rel="noreferrer" className="surface flex items-start gap-4 p-6 transition hover:border-gold">
                  <MessageCircle className="h-5 w-5 shrink-0 text-gold" />
                  <span><span className="block text-sm font-medium">WhatsApp</span><span className="mt-1 block text-xs text-muted">Chat with our team</span></span>
                </a>
              )}
              {settings.whatsappNumber && (
                <a href={`tel:+${settings.whatsappNumber}`} className="surface flex items-start gap-4 p-6 transition hover:border-gold">
                  <Phone className="h-5 w-5 shrink-0 text-gold" />
                  <span><span className="block text-sm font-medium">Call us</span><span className="mt-1 block text-xs text-muted">Monday – Saturday, 10am – 7pm IST</span></span>
                </a>
              )}
              <p className="text-xs leading-7 text-muted sm:col-span-3">Looking for an answer right away? <Link to="/faq" className="link-underline text-ink">Read the FAQs</Link> or <Link to="/shipping" className="link-underline text-ink">shipping information</Link>.</p>
            </section>
          )}

          <section className="flex flex-wrap items-center gap-6 border-t border-line pt-10">
            <Link to="/shop" className="btn-primary">Explore jewellery <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/contact" className="btn-outline">Talk to concierge</Link>
          </section>
        </div>
      </div>
    </>
  );
}
