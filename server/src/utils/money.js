import { env } from '../config/env.js';

export const toMinor = (amount) => Math.round(Number(amount) * 100);
export const fromMinor = (minor) => Number(minor || 0) / 100;

export function formatMoney(minor, currency = env.currency) {
  return new Intl.NumberFormat(env.locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(fromMinor(minor));
}

export function calcDiscount(subtotalMinor, coupon) {
  if (!coupon) return 0;
  if (subtotalMinor < coupon.minSpendMinor) return 0;
  let discount = coupon.type === 'percent'
    ? Math.round((subtotalMinor * coupon.value) / 10000) // value in basis points
    : coupon.value;
  if (coupon.maxDiscountMinor) discount = Math.min(discount, coupon.maxDiscountMinor);
  return Math.min(discount, subtotalMinor);
}
