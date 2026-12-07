import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ChevronDown, ChevronLeft, ChevronRight, Minus, Plus, Star, X } from 'lucide-react';
import { cx, formatMoney } from '../utils/format.js';
import { dismissToast } from '../store/uiSlice.js';

export function Button({ variant = 'primary', className = '', loading, children, ...props }) {
  const styles = { primary: 'btn-primary', outline: 'btn-outline', gold: 'btn-gold' };
  return (
    <button className={cx(styles[variant], className)} disabled={loading || props.disabled} {...props}>
      {loading && <Spinner small />}
      {children}
    </button>
  );
}

export function Spinner({ small }) {
  return <span className={cx('inline-block animate-spin rounded-full border-2 border-current border-t-transparent', small ? 'h-3.5 w-3.5' : 'h-6 w-6')} aria-label="Loading" />;
}

export function Price({ minor, compareAt, currency, className = '' }) {
  if (minor === undefined || minor === null) return null;
  const discounted = compareAt > minor;
  return (
    <span className={cx('inline-flex flex-wrap items-baseline gap-2', className)}>
      <span className={cx('font-medium', discounted && 'text-gold-dark')}>{formatMoney(minor, currency)}</span>
      {discounted && <span className="text-sm text-muted line-through">{formatMoney(compareAt, currency)}</span>}
    </span>
  );
}

export function Badge({ children, tone = 'gold', className = '' }) {
  const tones = { gold: 'bg-gold text-white', dark: 'bg-ink text-white', light: 'bg-white text-ink border border-line', green: 'bg-forest text-white' };
  return <span className={cx('inline-block px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.16em]', tones[tone], className)}>{children}</span>;
}

export function Breadcrumbs({ items = [] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-muted">
      <Link to="/" className="hover:text-gold-dark">Home</Link>
      {items.map((item, index) => (
        <React.Fragment key={`${item.label}-${index}`}>
          <ChevronRight className="h-3 w-3" />
          {item.to ? <Link to={item.to} className="hover:text-gold-dark">{item.label}</Link> : <span className="text-ink" aria-current="page">{item.label}</span>}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function Pagination({ page = 1, totalPages = 0, onChange }) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
    const start = Math.max(1, Math.min(page - 3, totalPages - 6));
    return start + i;
  }).filter((p) => p <= totalPages);
  return (
    <div className="mt-12 flex items-center justify-center gap-2">
      <button aria-label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)} className="grid h-10 w-10 place-items-center border border-line bg-white disabled:opacity-40 hover:border-gold"><ChevronLeft className="h-4 w-4" /></button>
      {pages.map((p) => (
        <button key={p} onClick={() => onChange(p)} className={cx('h-10 w-10 border text-sm transition', p === page ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-gold')}>{p}</button>
      ))}
      <button aria-label="Next page" disabled={page >= totalPages} onClick={() => onChange(page + 1)} className="grid h-10 w-10 place-items-center border border-line bg-white disabled:opacity-40 hover:border-gold"><ChevronRight className="h-4 w-4" /></button>
    </div>
  );
}

export function Rating({ value = 0, count, size = 14 }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} className={n <= Math.round(value) ? 'fill-gold text-gold' : 'text-line'} />)}
      {count !== undefined && <span className="ml-1 text-xs text-muted">({count})</span>}
    </span>
  );
}

export function Modal({ open, onClose, title, children, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/50 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label={title}>
      <div className={cx('max-h-[92vh] w-full overflow-y-auto bg-white shadow-float', size === 'lg' ? 'max-w-5xl' : size === 'sm' ? 'max-w-md' : 'max-w-2xl')}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-6 py-4">
          <h3 className="text-xl">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="p-1 text-muted hover:text-ink"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, title, children, side = 'right' }) {
  useEffect(() => {
    if (!open) return undefined;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[95] bg-ink/40 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className={cx('absolute top-0 h-full w-full max-w-md overflow-y-auto bg-white shadow-float transition-transform', side === 'right' ? 'right-0' : 'left-0')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-white px-6 py-5">
          <h3 className="text-xl">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="p-1 text-muted hover:text-ink"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-6">{children}</div>
      </aside>
    </div>
  );
}

export function Accordion({ items, defaultOpen = -1 }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((item, index) => (
        <div key={index}>
          <button className="flex w-full items-center justify-between py-5 text-left" onClick={() => setOpen(open === index ? -1 : index)} aria-expanded={open === index}>
            <span className="font-display text-lg">{item.title}</span>
            <ChevronDown className={cx('h-4 w-4 shrink-0 text-gold transition-transform', open === index && 'rotate-180')} />
          </button>
          {open === index && <div className="pb-6 text-sm leading-7 text-muted">{item.content}</div>}
        </div>
      ))}
    </div>
  );
}

export function Field({ label, error, hint, children, required }) {
  return (
    <label className="block">
      {label && <span className="label">{label}{required && <span className="ml-1 text-gold">*</span>}</span>}
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export const Input = forwardRef(function Input(props, ref) {
  return <input {...props} ref={ref} className={cx('field', props.className)} />;
});
export const Select = forwardRef(function Select({ children, ...props }, ref) {
  return <select {...props} ref={ref} className={cx('field', props.className)}>{children}</select>;
});
export const Textarea = forwardRef(function Textarea(props, ref) {
  return <textarea {...props} ref={ref} className={cx('field', props.className)} />;
});

export function Checkbox({ label, ...props }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm">
      <input type="checkbox" {...props} className="mt-0.5 h-4 w-4 accent-gold" />
      <span>{label}</span>
    </label>
  );
}

export function QuantityStepper({ value, onChange, max = 20 }) {
  return (
    <div className="inline-flex items-center border border-line bg-white">
      <button aria-label="Decrease quantity" className="grid h-10 w-10 place-items-center hover:text-gold disabled:opacity-40" disabled={value <= 1} onClick={() => onChange(Math.max(1, value - 1))}><Minus className="h-4 w-4" /></button>
      <span className="w-9 text-center text-sm" aria-live="polite">{value}</span>
      <button aria-label="Increase quantity" className="grid h-10 w-10 place-items-center hover:text-gold disabled:opacity-40" disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}><Plus className="h-4 w-4" /></button>
    </div>
  );
}

export function SectionHeading({ eyebrow, title, description, action, align = 'left' }) {
  return (
    <div className={cx('mb-10', align === 'center' && 'text-center')}>
      {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
      <h2 className="text-3xl sm:text-4xl">{title}</h2>
      {description && <p className={cx('mt-3 max-w-xl text-sm leading-7 text-muted', align === 'center' && 'mx-auto')}>{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-20 text-center">
      {Icon && <Icon className="mb-6 h-10 w-10 text-gold" strokeWidth={1.2} />}
      <h3 className="text-2xl">{title}</h3>
      {description && <p className="mt-3 max-w-md text-sm leading-7 text-muted">{description}</p>}
      {action && <div className="mt-7">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }) { return <div className={cx('skeleton', className)} />; }

export function Toaster() {
  const toasts = useSelector((state) => state.ui.toasts);
  const dispatch = useDispatch();
  useEffect(() => {
    if (!toasts.length) return undefined;
    const timers = toasts.map((t) => setTimeout(() => dispatch(dismissToast(t.id)), 4500));
    return () => timers.forEach(clearTimeout);
  }, [toasts, dispatch]);
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[110] flex w-[min(92vw,360px)] flex-col gap-2" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={cx('pointer-events-auto flex items-start justify-between gap-4 border-l-4 bg-white px-4 py-3 text-sm shadow-float', t.type === 'error' ? 'border-red-500' : t.type === 'info' ? 'border-forest' : 'border-gold')}>
          <span>{t.message}</span>
          <button onClick={() => dispatch(dismissToast(t.id))} aria-label="Dismiss"><X className="h-4 w-4 text-muted" /></button>
        </div>
      ))}
    </div>
  );
}

export function Reveal({ children, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { node.classList.add('is-visible'); observer.disconnect(); }
    }, { threshold: 0.08 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={cx('reveal', className)}>{children}</div>;
}

export function Tabs({ tabs, active, onChange }) {
  return (
    <div className="flex gap-6 overflow-x-auto border-b border-line" role="tablist">
      {tabs.map((tab) => (
        <button key={tab.id} role="tab" aria-selected={active === tab.id} onClick={() => onChange(tab.id)} className={cx('shrink-0 border-b-2 pb-3 text-xs font-semibold uppercase tracking-[0.16em] transition', active === tab.id ? 'border-gold text-gold-dark' : 'border-transparent text-muted hover:text-ink')}>{tab.label}</button>
      ))}
    </div>
  );
}

export function NavItem({ to, children, className }) {
  return <NavLink to={to} className={({ isActive }) => cx('link-underline text-sm', isActive && 'text-gold-dark', className)}>{children}</NavLink>;
}
