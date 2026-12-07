import { Inventory } from '../models/index.js';
import { AppError } from '../utils/AppError.js';

const insufficient = (message) => new AppError(409, 'INSUFFICIENT_STOCK', message);

export function available(inventory) {
  if (!inventory || !inventory.trackInventory) return Infinity;
  return Math.max(0, (inventory.quantity || 0) - (inventory.reserved || 0));
}

export async function checkStock(variantId, quantity, product = {}) {
  if (product.madeToOrder) return { ok: true, leadTimeDays: product.leadTimeDays || 7 };
  const inventory = await Inventory.findOne({ variantId, isActive: true }).lean();
  if (available(inventory) < quantity) {
    throw insufficient(inventory ? `Only ${available(inventory)} left in stock` : 'This configuration is currently out of stock');
  }
  return { ok: true, leadTimeDays: 0 };
}

export async function reserveMany(items) {
  const reserved = [];
  try {
    for (const item of items) {
      const result = await Inventory.findOneAndUpdate(
        {
          variantId: item.variantId,
          trackInventory: true,
          $expr: { $gte: [{ $subtract: ['$quantity', '$reserved'] }, item.quantity] },
        },
        { $inc: { reserved: item.quantity } },
        { new: true },
      ).lean();
      // A missing inventory document means untracked/always-available stock.
      reserved.push({ variantId: item.variantId, quantity: result ? item.quantity : 0 });
    }
    return reserved.filter((r) => r.quantity > 0);
  } catch (err) {
    await releaseMany(reserved);
    throw err;
  }
}

export async function releaseMany(reservations) {
  for (const r of reservations) {
    await Inventory.updateOne(
      { variantId: r.variantId, reserved: { $gte: r.quantity } },
      { $inc: { reserved: -r.quantity } },
    );
  }
}

export async function commitMany(reservations) {
  for (const r of reservations) {
    await Inventory.updateOne(
      { variantId: r.variantId, reserved: { $gte: r.quantity }, quantity: { $gte: r.quantity } },
      { $inc: { reserved: -r.quantity, quantity: -r.quantity } },
    );
  }
}
