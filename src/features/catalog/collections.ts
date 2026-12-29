/**
 * Shop-by-goal collections. Products carry no category field, so a
 * collection matches a product when any of its keywords appears in the
 * product name, slug, or short description. Pure + unit-tested.
 */

export interface GoalCollection {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  keywords: readonly string[];
}

export const GOAL_COLLECTIONS: readonly GoalCollection[] = [
  {
    slug: "postpartum",
    name: "Postpartum Recovery",
    tagline: "Support while your body heals",
    description:
      "Trainers made for the weeks and months after baby: gentle abdominal support, an extended back panel, and compression you can build up gradually. Always check with your healthcare provider before wearing shapewear postpartum.",
    keywords: ["postpartum", "recovery", "maternity", "after baby", "new mother", "post-baby"],
  },
  {
    slug: "everyday",
    name: "Everyday Comfort",
    tagline: "All-day shaping you can live in",
    description:
      "Light, breathable trainers for work, errands, and everything in between. Easy to wear for long stretches, easy to forget you are wearing at all. Best if you are new to waist trainers or want comfort first.",
    keywords: ["everyday", "comfort", "daily", "breathable", "underbust"],
  },
  {
    slug: "sculpt",
    name: "Maximum Sculpt",
    tagline: "Our firmest, most sculpted fit",
    description:
      "Maximum sculpting through the waist and midsection with our firmest hold. A statement fit: expect a snug embrace from the first wear, and size up if you are between sizes in High compression.",
    keywords: ["sculpt", "sculpting", "firm-control", "firm control", "workout"],
  },
] as const;

export type CollectionProductLike = {
  name: string;
  slug: string;
  shortDescription: string;
};

function haystack(product: CollectionProductLike): string {
  return `${product.name} ${product.slug} ${product.shortDescription}`.toLowerCase();
}

/** True when any collection keyword appears in the product text. */
export function productMatchesCollection(
  product: CollectionProductLike,
  collection: GoalCollection,
): boolean {
  const text = haystack(product);
  return collection.keywords.some((keyword) => text.includes(keyword.toLowerCase()));
}

/** All collections a product belongs to (usually zero or one). */
export function collectionsForProduct(product: CollectionProductLike): GoalCollection[] {
  return GOAL_COLLECTIONS.filter((collection) => productMatchesCollection(product, collection));
}

export function getGoalCollection(slug: string): GoalCollection | null {
  return GOAL_COLLECTIONS.find((collection) => collection.slug === slug) ?? null;
}

/** Filter a product list down to one collection, preserving order. */
export function filterByCollection<T extends CollectionProductLike>(
  products: readonly T[],
  collection: GoalCollection,
): T[] {
  return products.filter((product) => productMatchesCollection(product, collection));
}
