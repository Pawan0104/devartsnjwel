import { OptionSet, ProductVariant } from '../models/index.js';
import { normaliseConfiguration, configurationKey } from '../utils/configKey.js';
import { AppError } from '../utils/AppError.js';

const invalid = (message, details) => new AppError(400, 'INVALID_CONFIGURATION', message, details);

/**
 * Server-authoritative price calculation.
 * Accepts option keys only; every price component comes from the database.
 */
export async function calculateQuote(product, rawConfiguration = {}) {
  const configuration = normaliseConfiguration(rawConfiguration);
  const configured = product.customization?.options || {};
  const engravingAllowed = Boolean(product.customization?.allowEngraving);

  const keys = Object.keys(configured).filter((key) => Array.isArray(configured[key]) && configured[key].length);
  const sets = keys.length
    ? await OptionSet.find({ key: { $in: keys }, isActive: true }).lean()
    : [];
  const setByKey = new Map(sets.map((set) => [set.key, set]));

  let priceMinor = product.basePriceMinor;
  let multiplier = 1;
  const attributes = {};

  for (const key of keys) {
    const set = setByKey.get(key);
    if (!set) continue;
    const allowed = configured[key];
    const selected = configuration[key];

    if (!selected) {
      if (set.isRequired) throw invalid(`Option '${set.label}' is required for this product`, { field: key });
      continue;
    }
    if (!allowed.includes(selected)) {
      throw invalid(`'${selected}' is not available for '${set.label}' on this product`, { field: key, allowed });
    }
    const option = set.values.find((v) => v.value === selected && v.isActive);
    if (!option) throw invalid(`Option '${selected}' is not currently available`, { field: key });
    priceMinor += option.priceAdjustmentMinor || 0;
    multiplier *= (option.multiplierBps || 10000) / 10000;
    attributes[key] = option.label;
  }

  const unknown = Object.keys(configuration).filter((key) => key !== 'engraving' && !keys.includes(key));
  if (unknown.length) throw invalid('Unsupported customisation option supplied', { fields: unknown });

  if (configuration.engraving) {
    if (!engravingAllowed) throw invalid('Engraving is not available for this product', { field: 'engraving' });
    priceMinor += product.customization?.engravingPriceMinor || 0;
    attributes.engraving = configuration.engraving;
  }

  const unitPriceMinor = Math.round(priceMinor * multiplier);
  const key = configurationKey(configuration);

  return {
    productId: product._id,
    configuration,
    configurationKey: key,
    attributes,
    sku: `${product.sku}-${key.slice(0, 8).toUpperCase()}`,
    unitPriceMinor,
    compareAtPriceMinor: product.compareAtPriceMinor || 0,
    currency: product.currency || 'INR',
    leadTimeDays: product.madeToOrder ? product.leadTimeDays || 7 : 0,
  };
}

export async function resolveVariant(product, configuration) {
  const quote = await calculateQuote(product, configuration);
  let variant = await ProductVariant.findOne({ productId: product._id, configurationKey: quote.configurationKey }).lean();
  if (!variant) {
    try {
      variant = await ProductVariant.create({
        productId: product._id,
        configurationKey: quote.configurationKey,
        attributes: quote.attributes,
        sku: quote.sku,
        priceMinor: quote.unitPriceMinor,
        imageUrl: product.images?.[0]?.url,
      });
    } catch (err) {
      if (err.code !== 11000) throw err;
      variant = await ProductVariant.findOne({ productId: product._id, configurationKey: quote.configurationKey }).lean();
    }
  }
  return { ...quote, variantId: variant._id || variant.id, variant };
}
