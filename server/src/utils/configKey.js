import crypto from 'node:crypto';

export const CONFIG_KEYS = ['metal', 'purity', 'gemstone', 'shape', 'carat', 'setting', 'ringSize', 'diamondType', 'engraving'];

export function normaliseConfiguration(input = {}) {
  const out = {};
  for (const key of CONFIG_KEYS) {
    const value = input[key];
    if (value === undefined || value === null || value === '') continue;
    out[key] = key === 'engraving' ? String(value).trim().slice(0, 30) : String(value).trim();
  }
  return out;
}

export function configurationKey(config = {}) {
  const sorted = Object.keys(config).sort().reduce((acc, k) => ({ ...acc, [k]: config[k] }), {});
  return crypto.createHash('sha256').update(JSON.stringify(sorted)).digest('hex');
}

export function quoteToken({ productId, configuration, unitPriceMinor }, secret) {
  const payload = `${productId}.${configurationKey(configuration)}.${unitPriceMinor}`;
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('hex').slice(0, 24);
  return `${Buffer.from(payload).toString('base64url')}.${signature}`;
}
