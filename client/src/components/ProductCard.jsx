import React from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Eye, Heart } from 'lucide-react';
import { Badge, Price, Rating } from './ui.jsx';
import { addToCart } from '../store/cartSlice.js';
import { toggleWishlist } from '../store/wishlistSlice.js';
import { toast } from '../store/uiSlice.js';
import { cx, errorMessage } from '../utils/format.js';
import { defaultConfiguration } from './Configurator.jsx';

export function ProductCard({ product, onQuickView }) {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const wishlist = useSelector((s) => s.wishlist.items);
  const saved = wishlist.some((item) => String(item.productId?._id || item.productId) === String(product._id));
  const image = product.images?.find((i) => i.isPrimary) || product.images?.[0];

  const quickAdd = async () => {
    if (!user) {
      dispatch(toast({ type: 'info', message: 'Please sign in to save your bag across devices.' }));
    }
    try {
      await dispatch(addToCart({ productId: product._id, configuration: defaultConfiguration(product), quantity: 1 })).unwrap();
      dispatch(toast({ message: `${product.title} added to your bag.` }));
    } catch (e) {
      dispatch(toast({ type: 'error', message: errorMessage(e) }));
    }
  };

  const save = async () => {
    try {
      await dispatch(toggleWishlist(product._id)).unwrap();
    } catch {
      dispatch(toast({ type: 'error', message: 'Please sign in to use your wishlist.' }));
    }
  };

  return (
    <article className="group relative bg-white">
      <div className="relative aspect-[4/5] overflow-hidden bg-ivory">
        <Link to={`/p/${product.slug}`} aria-label={product.title}>
          <img src={image?.url} alt={image?.alt || product.title} loading="lazy" decoding="async" className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]" />
          {product.images?.[1] && <img src={product.images[1].url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-700 group-hover:opacity-100" />}
        </Link>
        <div className="absolute left-3 top-3 flex flex-col gap-1">
          {product.isNewArrival && <Badge tone="dark">New</Badge>}
          {product.compareAtPriceMinor > product.basePriceMinor && <Badge>Sale</Badge>}
          {product.isPersonalizable && <Badge tone="light">Personalisable</Badge>}
        </div>
        <div className="absolute right-3 top-3 flex flex-col gap-2 opacity-100 transition lg:opacity-0 lg:group-hover:opacity-100">
          <button onClick={save} aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'} className="grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow-sm hover:text-gold-dark">
            <Heart className={cx('h-4 w-4', saved && 'fill-gold text-gold')} />
          </button>
          {onQuickView && <button onClick={() => onQuickView(product)} aria-label="Quick view" className="grid h-9 w-9 place-items-center rounded-full bg-white/95 shadow-sm hover:text-gold-dark"><Eye className="h-4 w-4" /></button>}
        </div>
        <button onClick={quickAdd} className="absolute bottom-0 left-0 right-0 translate-y-full bg-ink py-3.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white transition-transform duration-300 group-hover:translate-y-0 focus:translate-y-0">Add to bag</button>
      </div>
      <div className="px-1 py-5">
        <p className="text-[10px] uppercase tracking-[0.18em] text-gold-dark">{product.occasion?.[0] || 'Fine Jewellery'}</p>
        <h3 className="mt-2 font-display text-xl leading-snug"><Link to={`/p/${product.slug}`} className="hover:text-gold-dark">{product.title}</Link></h3>
        {product.ratingCount > 0 && <div className="mt-2"><Rating value={product.ratingAvg} count={product.ratingCount} /></div>}
        <div className="mt-3 text-sm"><Price minor={product.basePriceMinor} compareAt={product.compareAtPriceMinor} currency={product.currency} /></div>
      </div>
    </article>
  );
}
