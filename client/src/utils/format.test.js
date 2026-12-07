import { describe, expect, it } from 'vitest';
import { buildQuery, cx, errorMessage, formatMoney, slugify, truncate } from './format.js';

describe('format utilities', () => {
  it('formats money from minor units', () => {
    expect(formatMoney(1234500)).toContain('12,345');
    expect(formatMoney(0)).toContain('0');
  });

  it('joins truthy class names only', () => {
    expect(cx('a', false, null, 'b', undefined, '')).toBe('a b');
  });

  it('truncates long text and passes short text through', () => {
    expect(truncate('abcdef', 3)).toBe('abc…');
    expect(truncate('abc', 3)).toBe('abc');
    expect(truncate(null)).toBe('');
  });

  it('extracts API error messages with a safe fallback', () => {
    expect(errorMessage({ response: { data: { error: { message: 'Invalid coupon' } } } })).toBe('Invalid coupon');
    expect(errorMessage(new Error('Network down'))).toBe('Network down');
    expect(errorMessage({})).toBe('Something went wrong. Please try again.');
  });

  it('slugifies text for SEO URLs', () => {
    expect(slugify('  Halo   Ring & Co. ')).toBe('halo-ring-co');
  });

  it('builds stable query strings and skips empty values', () => {
    expect(buildQuery({ q: 'ring', metal: ['gold', 'silver'], page: 1, empty: '', skip: null }))
      .toBe('?q=ring&metal=gold&metal=silver&page=1');
    expect(buildQuery()).toBe('');
    expect(buildQuery('/products', { q: 'ring' })).toBe('/products?q=ring');
  });
});
