import type { PublicProduct } from "./catalog";

/**
 * Pickup loads and bulk bags are separate products in the database for each
 * seasoning and wood type, named "Fully Seasoned Pickup Load — Softwood".
 * This reads those names so the site can group and label them. Anything named
 * differently is simply shown under its own name.
 */
const PATTERN = /^(Fully Seasoned|Part-Seasoned) (Pickup Load|Bulk Bag)(?:\s+[—–-]\s+(.+))?$/i;

export type Described = {
  /** "Pickup load", or the product's own name */
  title: string;
  /** "Fully seasoned softwood", or the unit it's sold in */
  detail: string;
  seasoning: "full" | "part" | null;
  wood: string | null;
};

export function describe(p: Pick<PublicProduct, "name" | "unitLabel">): Described {
  const m = PATTERN.exec(p.name.trim());
  if (!m) return { title: p.name, detail: p.unitLabel.replace(/^per /, "Price per "), seasoning: null, wood: null };
  const full = m[1].toLowerCase().startsWith("fully");
  const wood = m[3]?.trim() || null;
  return {
    title: m[2].toLowerCase() === "pickup load" ? "Pickup load" : "Bulk bag",
    detail: `${full ? "Fully seasoned" : "Part-seasoned"}${wood ? ` ${wood.toLowerCase()}` : ""}`,
    seasoning: full ? "full" : "part",
    wood,
  };
}

export type ProductGroup = { key: string; title: string; seasoning: Described["seasoning"]; variants: PublicProduct[] };

/** One group per card in the shop: softwood and hardwood versions sit together. */
export function groupProducts(products: PublicProduct[]): ProductGroup[] {
  const groups = new Map<string, ProductGroup>();
  for (const p of products) {
    const d = describe(p);
    const key = d.seasoning ? `${d.seasoning}:${d.title}` : p.id;
    const group = groups.get(key);
    if (group) group.variants.push(p);
    else groups.set(key, { key, title: d.title, seasoning: d.seasoning, variants: [p] });
  }
  return [...groups.values()];
}
