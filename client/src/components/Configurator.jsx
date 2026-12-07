import React from 'react';
import { Field, Input, Skeleton } from './ui.jsx';
import { cx, formatMoney } from '../utils/format.js';

export function defaultConfiguration(product) {
  const options = product?.customization?.options || {};
  const result = {};
  Object.entries(options).forEach(([key, values]) => {
    if (Array.isArray(values) && values.length) result[key] = values[0];
  });
  return result;
}

export function Configurator({ product, optionSets = [], configuration, onChange, quote, quoteLoading }) {
  const set = (key, value) => onChange({ ...configuration, [key]: value });
  const sets = optionSets.filter((optionSet) => Array.isArray(product?.customization?.options?.[optionSet.key]));

  if (!product?.customization?.enabled || sets.length === 0) {
    return <p className="text-sm leading-6 text-muted">This piece is offered in the finishing shown. Each one is hand-checked before it leaves the atelier.</p>;
  }

  return (
    <div className="space-y-7">
      {sets.map((optionSet) => {
        const allowed = product.customization.options[optionSet.key] || [];
        const values = optionSet.values.filter((v) => v.isActive && allowed.includes(v.value));
        if (!values.length) return null;
        return (
          <fieldset key={optionSet.key}>
            <legend className="label">{optionSet.label}<span className="ml-2 normal-case tracking-normal text-muted">— {configuration[optionSet.key] ? values.find((v) => v.value === configuration[optionSet.key])?.label : 'Choose an option'}</span></legend>
            <div className="flex flex-wrap gap-2">
              {values.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => set(optionSet.key, option.value)}
                  aria-pressed={configuration[optionSet.key] === option.value}
                  className={cx('min-w-[64px] border px-4 py-2.5 text-xs transition', configuration[set.key] === option.value ? 'border-gold bg-gold text-white' : 'border-line bg-white text-ink hover:border-gold')}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </fieldset>
        );
      })}

      {product.customization.allowEngraving && (
        <Field label="Engraving" hint={`Up to 30 characters · +${formatMoney(product.customization.engravingPriceMinor || 0)}`}>
          <Input value={configuration.engraving || ''} maxLength={30} placeholder="Make it yours" onChange={(e) => set('engraving', e.target.value)} />
        </Field>
      )}

      <div className="border-t border-line pt-5">
        {quoteLoading ? <Skeleton className="h-8 w-40" /> : (
          <div className="flex items-baseline gap-3">
            <span className="font-display text-3xl">{formatMoney(quote?.unitPriceMinor ?? product.basePriceMinor, quote?.currency)}</span>
            {quote?.compareAtPriceMinor > quote?.unitPriceMinor && <span className="text-sm text-muted line-through">{formatMoney(quote.compareAtPriceMinor, quote.currency)}</span>}
          </div>
        )}
        <p className="mt-2 text-xs text-muted">Price is calculated by our atelier for your selected configuration.</p>
      </div>
    </div>
  );
}
