import test from 'node:test';
import assert from 'node:assert/strict';
import { mock } from 'node:test';
import { OptionSet } from '../models/index.js';
import { calculateQuote } from '../services/pricing.service.js';
import { calcDiscount } from '../utils/money.js';
import { configurationKey, normaliseConfiguration } from '../utils/configKey.js';

const optionSets = [
  { key: 'metal', label: 'Metal', isRequired: true, values: [
    { value: 'gold', label: 'Gold', priceAdjustmentMinor: 0, isActive: true },
    { value: 'silver', label: 'Silver', priceAdjustmentMinor: -50000, isActive: true },
  ] },
  { key: 'purity', label: 'Purity', isRequired: true, values: [
    { value: '14k', label: '14K', multiplierBps: 10000, isActive: true },
    { value: '18k', label: '18K', multiplierBps: 13200, isActive: true },
  ] },
  { key: 'gemstone', label: 'Gemstone', values: [
    { value: 'ruby', label: 'Ruby', priceAdjustmentMinor: 80000, isActive: true },
  ] },
];

function product(overrides = {}) {
  return {
    _id: '507f1f77bcf86cd799439011', sku: 'TEST-1', basePriceMinor: 100000,
    currency: 'INR', compareAtPriceMinor: 0, madeToOrder: false,
    customization: {
      enabled: true, allowEngraving: true, engravingPriceMinor: 5000,
      options: { metal: ['gold', 'silver'], purity: ['14k', '18k'], gemstone: ['ruby'] },
    },
    ...overrides,
  };
}

test('quote sums adjustments and applies purity multiplier once', async () => {
  mock.method(OptionSet, 'find', () => ({ lean: async () => optionSets }));
  const quote = await calculateQuote(product(), { metal: 'gold', purity: '18k', gemstone: 'ruby' });
  // (100000 + 0 + 80000) * 1.32 = 237600
  assert.equal(quote.unitPriceMinor, 237600);
  assert.deepEqual(quote.attributes, { metal: 'Gold', purity: '18K', gemstone: 'Ruby' });
  mock.restoreAll();
});

test('quote rejects options not enabled on the product', async () => {
  mock.method(OptionSet, 'find', () => ({ lean: async () => optionSets }));
  await assert.rejects(
    () => calculateQuote(product(), { metal: 'gold', purity: '14k', gemstone: 'diamond' }),
    (err) => err.code === 'INVALID_CONFIGURATION',
  );
  mock.restoreAll();
});

test('quote requires configured required options', async () => {
  mock.method(OptionSet, 'find', () => ({ lean: async () => optionSets }));
  await assert.rejects(
    () => calculateQuote(product(), { gemstone: 'ruby' }),
    (err) => err.code === 'INVALID_CONFIGURATION',
  );
  mock.restoreAll();
});

test('quote prices engraving only when product allows it', async () => {
  mock.method(OptionSet, 'find', () => ({ lean: async () => optionSets }));
  const quote = await calculateQuote(product(), { metal: 'gold', purity: '14k', engraving: 'Forever' });
  assert.equal(quote.unitPriceMinor, 105000);
  await assert.rejects(
    () => calculateQuote(product({ customization: { enabled: false, options: {}, allowEngraving: false } }), { engraving: 'x' }),
    (err) => err.code === 'INVALID_CONFIGURATION',
  );
  mock.restoreAll();
});

test('coupon discount applies percentage basis points and cap', () => {
  assert.equal(calcDiscount(100000, { type: 'percent', value: 1000, minSpendMinor: 0, maxDiscountMinor: 5000 }), 5000);
  assert.equal(calcDiscount(100000, { type: 'fixed', value: 2500, minSpendMinor: 200000, maxDiscountMinor: 0 }), 0);
});

test('configuration key is order-independent and engraving is bounded', () => {
  const a = configurationKey(normaliseConfiguration({ metal: 'gold', purity: '14k', engraving: '  love  ' }));
  const b = configurationKey({ purity: '14k', engraving: 'love', metal: 'gold' });
  assert.equal(a, b);
  assert.equal(normaliseConfiguration({ engraving: 'x'.repeat(100) }).engraving.length, 30);
});
