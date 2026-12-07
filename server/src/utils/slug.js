import slugify from 'slugify';

export const makeSlug = (value) => slugify(String(value || ''), { lower: true, strict: true, trim: true });

export function uniqueSlug(base, Model) {
  const root = makeSlug(base) || 'item';
  return (async () => {
    let slug = root;
    let n = 1;
    while (await Model.exists({ slug })) slug = `${root}-${n++}`;
    return slug;
  })();
}
