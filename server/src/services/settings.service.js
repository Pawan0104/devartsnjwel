import { SiteSettings } from '../models/index.js';

let cache = null;

export async function getSettings({ fresh = false } = {}) {
  if (cache && !fresh) return cache;
  let settings = await SiteSettings.findOne({ key: 'site' }).lean();
  if (!settings) {
    await SiteSettings.updateOne({ key: 'site' }, { $setOnInsert: { key: 'site' } }, { upsert: true });
    settings = await SiteSettings.findOne({ key: 'site' }).lean();
  }
  cache = settings;
  return settings;
}

export function clearSettingsCache() {
  cache = null;
}
