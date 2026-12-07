import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Gem, Search } from 'lucide-react';
import { SEO } from '../components/SEO.jsx';

export default function NotFound() {
  return (
    <>
      <SEO title="Page not found" description="The page you were looking for could not be found." path="/404" noindex />
      <section className="container-aurelia grid min-h-[65vh] items-center gap-12 py-16 lg:grid-cols-2">
        <div>
          <p className="eyebrow mb-4">404 · Not found</p>
          <h1 className="text-6xl leading-none sm:text-7xl">A little off course</h1>
          <p className="mt-6 max-w-md text-sm leading-8 text-muted">This page has moved, or perhaps it never existed. The collection is still waiting for you.</p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Link to="/" className="btn-primary">Back home <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/shop" className="btn-outline">Browse jewellery</Link>
          </div>
          <div className="mt-8 flex gap-6 text-xs">
            <Link to="/search" className="inline-flex items-center gap-2 text-muted hover:text-gold-dark"><Search className="h-4 w-4" /> Search the atelier</Link>
            <Link to="/contact" className="inline-flex items-center gap-2 text-muted hover:text-gold-dark"><Gem className="h-4 w-4" /> Ask concierge</Link>
          </div>
        </div>
        <div className="relative hidden aspect-[4/5] overflow-hidden bg-[#F3EDE4] lg:block">
          <img src="https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1000&q=80" alt="Fine jewellery" className="h-full w-full object-cover" />
          <span className="absolute bottom-8 left-8 bg-white/90 px-5 py-3 text-[10px] uppercase tracking-[0.22em]">Every piece has a place</span>
        </div>
      </section>
    </>
  );
}
