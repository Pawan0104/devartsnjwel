import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { catalogApi } from '../api/endpoints.js';
import { addToCart } from '../store/cartSlice.js';
import { toast } from '../store/uiSlice.js';
import { errorMessage } from '../utils/format.js';
import { Button, Modal, Spinner } from './ui.jsx';
import { Configurator, defaultConfiguration } from './Configurator.jsx';

export function QuickView({ product, onClose }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [detail, setDetail] = useState(null);
  const [configuration, setConfiguration] = useState({});
  const [quote, setQuote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let active = true;
    catalogApi.product(product.slug).then((data) => {
      if (!active) return;
      setDetail(data);
      const defaults = defaultConfiguration(data.product);
      setConfiguration(defaults);
      setLoading(false);
    }).catch(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [product.slug]);

  useEffect(() => {
    if (!detail) return undefined;
    let active = true;
    setQuote(null);
    catalogApi.quote(detail.product._id, configuration).then((data) => { if (active) setQuote(data); }).catch(() => {});
    return () => { active = false; };
  }, [detail, configuration]);

  const add = async () => {
    setAdding(true);
    try {
      await dispatch(addToCart({ productId: detail.product._id, configuration, quantity: 1 })).unwrap();
      dispatch(toast({ message: 'Added to your bag.' }));
      onClose();
    } catch (e) {
      dispatch(toast({ type: 'error', message: errorMessage(e) }));
    } finally { setAdding(false); }
  };

  return (
    <Modal open onClose={onClose} title="Quick view" size="lg">
      {loading ? <div className="grid h-96 place-items-center"><Spinner /></div> : (
        <div className="grid gap-8 md:grid-cols-2">
          <img src={detail?.product?.images?.[0]?.url} alt={detail?.product?.title} className="aspect-[4/5] w-full object-cover" />
          <div>
            <p className="eyebrow">{detail?.product?.categoryIds?.[0]?.name || 'Fine Jewellery'}</p>
            <h2 className="mt-2 text-3xl">{detail?.product?.title}</h2>
            <p className="mt-4 text-sm leading-7 text-muted">{detail?.product?.description}</p>
            <div className="my-7">
              <Configurator product={detail?.product} optionSets={detail?.optionSets} configuration={configuration} onChange={setConfiguration} quote={quote} quoteLoading={!quote} />
            </div>
            <Button loading={adding} onClick={add} className="w-full">Add to bag</Button>
            <button onClick={() => { onClose(); navigate(`/p/${product.slug}`); }} className="mt-4 w-full text-center text-xs uppercase tracking-[0.16em] text-muted hover:text-gold-dark">View full details</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
