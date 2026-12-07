import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Heart, X } from 'lucide-react';
import { userApi } from '../../api/endpoints.js';
import { toast } from '../../store/uiSlice.js';
import { errorMessage } from '../../utils/format.js';
import { EmptyState, Skeleton } from '../../components/ui.jsx';
import { ProductCard } from '../../components/ProductCard.jsx';
import { QuickView } from '../../components/QuickView.jsx';

export default function Wishlist() {
  const dispatch = useDispatch();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quickView, setQuickView] = useState(null);

  // Read the wishlist directly: the wishlist slice stores the API envelope
  // as its items array, which would break the shared ProductCard.
  useEffect(() => {
    let active = true;
    userApi.wishlist().then((res) => {
      if (!active) return;
      setItems(Array.isArray(res) ? res : []);
      setLoading(false);
    }).catch((e) => { if (active) { setError(errorMessage(e)); setLoading(false); } });
    return () => { active = false; };
  }, []);

  const remove = async (productId) => {
    try {
      await userApi.toggleWishlist(productId);
      setItems((current) => current.filter((item) => String(item.productId?._id || item.productId) !== String(productId)));
      dispatch(toast({ message: 'Removed from your wishlist.' }));
    } catch (e) { dispatch(toast({ type: 'error', message: errorMessage(e) })); }
  };

  if (loading) return <div className="grid grid-cols-2 gap-5 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="aspect-[4/5] w-full" />)}</div>;

  if (error) return <EmptyState title="Wishlist unavailable" description={error} />;

  const products = items.map((item) => item.productId).filter(Boolean);
  if (!products.length) return <EmptyState icon={Heart} title="Your wishlist is empty" description="Save the pieces you love and they'll wait for you here." action={<Link to="/shop" className="btn-primary">Explore jewellery</Link>} />;

  return (
    <div>
      <p className="eyebrow mb-6">Saved pieces</p>
      <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-3">
        {products.map((product) => (
          <div key={product._id} className="relative group">
            <ProductCard product={product} onQuickView={setQuickView} />
            <button type="button" onClick={() => remove(product._id)} aria-label={`Remove ${product.title} from wishlist`} className="absolute right-2 top-2 z-10 grid h-9 w-9 place-items-center rounded-full bg-white shadow-sm hover:text-red-600">
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <div className="mt-12 text-center"><Link to="/shop" className="btn-outline">Continue exploring</Link></div>
      {quickView && <QuickView product={quickView} onClose={() => setQuickView(null)} />}
    </div>
  );
}
