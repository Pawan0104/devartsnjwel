export const CURRENCY = import.meta.env.VITE_CURRENCY || 'INR';
export const LOCALE = import.meta.env.VITE_CURRENCY_LOCALE || 'en-IN';

export function formatMoney(minor, currency = CURRENCY) {
  const value = Number(minor || 0) / 100;
  return new Intl.NumberFormat(LOCALE, { style: 'currency', currency, maximumFractionDigits: value % 1 === 0 ? 0 : 2 }).format(value);
}

export const cx = (...classes) => classes.filter(Boolean).join(' ');

export const truncate = (text, max = 120) => (text?.length > max ? `${text.slice(0, max).trim()}…` : text || '');

export function errorMessage(error) {
  return error?.response?.data?.error?.message || error?.message || 'Something went wrong. Please try again.';
}

export function errorCode(error) {
  return error?.response?.data?.error?.code || 'INTERNAL';
}

export const slugify = (value) => String(value || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function buildQuery(baseOrParams = {}, params = {}) {
  const hasBase = typeof baseOrParams === 'string';
  const base = hasBase ? baseOrParams : '';
  const source = hasBase ? params : baseOrParams;
  const search = new URLSearchParams();
  Object.entries(source).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length)) return;
    if (Array.isArray(value)) value.forEach((v) => search.append(key, v));
    else search.set(key, value);
  });
  const query = search.toString();
  return `${base}${query ? `?${query}` : ''}`;
}

export const debounce = (fn, wait = 300) => {
  let timer;
  const wrapped = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
  wrapped.cancel = () => clearTimeout(timer);
  return wrapped;
};
