/**
 * Slug + SKU helpers for admin product management (pure).
 * Ported from legacy create-product/update-product actions.
 */

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

/** First free slug for a base name given the taken set (legacy: counter suffix). */
export function nextAvailableSlug(name: string, taken: ReadonlySet<string>): string {
  const base = slugify(name) || "product";
  if (!taken.has(base)) return base;
  let counter = 1;
  while (taken.has(`${base}-${counter}`)) counter += 1;
  return `${base}-${counter}`;
}

export function buildSku(slug: string, size: string, compressionLevel: string): string {
  return `${slugify(slug).toUpperCase()}-${size}-${compressionLevel}`;
}

/** First free SKU given the taken set (legacy update-path behavior). */
export function nextAvailableSku(
  slug: string,
  size: string,
  compressionLevel: string,
  taken: ReadonlySet<string>,
): string {
  const base = buildSku(slug, size, compressionLevel);
  if (!taken.has(base)) return base;
  let counter = 1;
  while (taken.has(`${base}-${counter}`)) counter += 1;
  return `${base}-${counter}`;
}
