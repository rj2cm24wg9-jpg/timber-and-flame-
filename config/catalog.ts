/**
 * Default products and delivery zones used to seed the database.
 * Live prices are edited at /admin/products and /admin/delivery.
 *
 * Prices are stored in PENCE (integers) to avoid floating-point errors.
 * Source: the current price board on the honesty stand.
 */

export type ProductVisual = "firewood" | "kindling" | "salt";

export const DEFAULT_PRODUCTS = [
  {
    id: "fully-seasoned-pickup-load",
    name: "Fully Seasoned Pickup Load — Softwood",
    shortDescription:
      "L200 pickup bed full of fully seasoned softwood logs. This is a loose load, not bagged. The load is stacked when delivered.",
    unitLabel: "per load",
    pricePence: 17000,
    image: "/images/pickup-load.jpg",
    visual: "firewood" as ProductVisual,
    accent: "green",
    sortOrder: 1,
    active: true,
  },
  {
    id: "fully-seasoned-pickup-hardwood",
    name: "Fully Seasoned Pickup Load — Hardwood",
    shortDescription:
      "L200 pickup bed full of fully seasoned hardwood logs. This is a loose load, not bagged. The load is stacked when delivered.",
    unitLabel: "per load",
    pricePence: 19000,
    image: "/images/pickup-load.jpg",
    visual: "firewood" as ProductVisual,
    accent: "green",
    sortOrder: 2,
    active: true,
  },
  {
    id: "fully-seasoned-bulk-softwood",
    name: "Fully Seasoned Bulk Bag — Softwood",
    shortDescription: "Fully seasoned softwood logs supplied in a bulk bag, for a wood burner, fireplace or fire pit.",
    unitLabel: "per bag",
    pricePence: 11500,
    image: "/images/bulk-bag-of-logs.jpg",
    visual: "firewood" as ProductVisual,
    accent: "green",
    sortOrder: 3,
    active: true,
  },
  {
    id: "fully-seasoned-bulk-bag",
    name: "Fully Seasoned Bulk Bag — Hardwood",
    shortDescription: "Fully seasoned hardwood logs supplied in a bulk bag, for a wood burner, fireplace or fire pit.",
    unitLabel: "per bag",
    pricePence: 13500,
    image: "/images/bulk-bag-of-logs.jpg",
    visual: "firewood" as ProductVisual,
    accent: "green",
    sortOrder: 4,
    active: true,
  },
  {
    id: "pickup-load",
    name: "Part-Seasoned Pickup Load — Softwood",
    shortDescription:
      "L200 pickup bed full of part-seasoned softwood logs. This is a loose load, not bagged. The load is stacked when delivered.",
    unitLabel: "per load",
    pricePence: 9500,
    image: "/images/pickup-load.jpg",
    visual: "firewood" as ProductVisual,
    accent: "orange",
    sortOrder: 5,
    active: true,
  },
  {
    id: "bulk-bag-of-logs",
    name: "Part-Seasoned Bulk Bag — Softwood",
    shortDescription: "Part-seasoned softwood logs supplied in a bulk bag. They need more time to dry before you burn them.",
    unitLabel: "per bag",
    pricePence: 6500,
    image: "/images/bulk-bag-of-logs.jpg",
    visual: "firewood" as ProductVisual,
    accent: "orange",
    sortOrder: 6,
    active: true,
  },
  {
    id: "seasoned-firewood",
    name: "Seasoned Firewood",
    shortDescription: "Quality seasoned firewood supplied in convenient bags.",
    unitLabel: "per bag",
    pricePence: 1000,
    image: "/images/firewood-bags.jpg",
    visual: "firewood" as ProductVisual,
    accent: "green",
    sortOrder: 7,
    active: true,
  },
  {
    id: "kindling",
    name: "Netted Bag of Kindling",
    shortDescription: "Dry kindling supplied in a 75cm × 45cm netted bag.",
    unitLabel: "per bag",
    pricePence: 700,
    image: "/images/kindling-bag.jpg",
    visual: "kindling" as ProductVisual,
    accent: "orange",
    sortOrder: 8,
    active: true,
  },
  {
    id: "road-salt",
    name: "Road Salt",
    shortDescription: "Road salt for helping keep paths, driveways and access areas safer during icy weather.",
    unitLabel: "per bag",
    pricePence: 500,
    image: null,
    visual: "salt" as ProductVisual,
    accent: "blue",
    sortOrder: 9,
    active: true,
  },
] as const;

/**
 * Delivery zones. The first enabled zone whose postcode prefixes match the
 * customer's postcode is used. A zone with NO prefixes is the catch-all.
 *
 * chargePence:
 *   0     → free delivery
 *   >0    → fixed charge added to the order
 *   null  → charge not set yet: the order can still be placed, but the
 *           delivery charge is confirmed by phone and online card payment
 *           is not offered (we never charge a made-up amount).
 *
 * NOTE: "PH7" is the Crieff postcode district. Please confirm that free
 * delivery should apply to the whole of PH7 (it includes some villages
 * around the town) or narrow it (e.g. "PH7 3", "PH7 4") in /admin/delivery.
 */
export const DEFAULT_DELIVERY_ZONES = [
  {
    id: "crieff",
    name: "Crieff",
    description: "Free delivery anywhere in Crieff.",
    postcodePrefixes: ["PH7"],
    chargePence: 0,
    enabled: true,
    sortOrder: 1,
  },
  {
    id: "outside-crieff",
    name: "Outside Crieff",
    description: "Surrounding areas of Perthshire.",
    postcodePrefixes: [] as string[],
    chargePence: null as number | null,
    enabled: true,
    sortOrder: 99,
  },
];

/**
 * Temporary stock status (20 Dec 2026): these products stay visible with
 * their usual description, image and price, but cannot be added to the
 * basket or ordered. Remove an id from this set to put it back on sale.
 */
export const SOLD_OUT_PRODUCT_IDS: ReadonlySet<string> = new Set([
  "fully-seasoned-pickup-hardwood", // Fully Seasoned Hardwood Pickup Load — £190
  "fully-seasoned-bulk-hardwood", // Fully Seasoned Hardwood Bulk Bag — £135 (config id)
  "fully-seasoned-bulk-bag", // Fully Seasoned Hardwood Bulk Bag — £135 (live database id)
]);

export function isSoldOut(productId: string): boolean {
  return SOLD_OUT_PRODUCT_IDS.has(productId);
}

/** Hard limits that protect against silly or abusive orders. */
export const ORDER_LIMITS = {
  maxQuantityPerLine: 50,
  maxLines: 10,
};
