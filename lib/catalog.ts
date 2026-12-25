import "server-only";
import { unstable_cache } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "./db";
import { DEFAULT_PRODUCTS, DEFAULT_DELIVERY_ZONES, isSoldOut } from "@/config/catalog";
import { DEFAULT_SETTINGS } from "@/config/business";
import type { ZoneRule } from "./delivery";

export const CACHE_TAGS = { catalog: "catalog", settings: "settings" } as const;

export type PublicProduct = {
  id: string;
  name: string;
  shortDescription: string;
  unitLabel: string;
  pricePence: number;
  image: string | null;
  visual: string;
  accent: string;
  soldOut: boolean;
};

export type PublicSettings = typeof DEFAULT_SETTINGS;

/**
 * May the config defaults stand in for the database? Only in development, or
 * in a build that isn't for the live site. Running live, an error is better
 * than an out-of-date price: Next keeps serving the last good page instead.
 */
function defaultsAllowed(): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  return process.env.NEXT_PHASE === "phase-production-build" && process.env.VERCEL_ENV !== "production";
}

async function orDefaults<T>(read: () => Promise<T>, defaults: T): Promise<T> {
  try {
    return await read();
  } catch (e) {
    if (!defaultsAllowed()) throw e;
    console.error("[catalog] DB unavailable, using config defaults", e);
    return defaults;
  }
}

/*
 * Public reads of products / zones / settings. Cached and tagged, so an admin
 * edit refreshes every page straight away, with no rebuild. Errors are thrown
 * out of the cached functions so that a failure is never stored as a result.
 */
const readProducts = unstable_cache(
  async () => {
    const p = schema.products;
    return db
      .select({
        id: p.id,
        name: p.name,
        shortDescription: p.shortDescription,
        unitLabel: p.unitLabel,
        pricePence: p.pricePence,
        image: p.image,
        visual: p.visual,
        accent: p.accent,
      })
      .from(p)
      .where(eq(p.active, true))
      .orderBy(asc(p.sortOrder));
  },
  ["active-products-v2"],
  { tags: [CACHE_TAGS.catalog], revalidate: 3600 },
);

export async function getActiveProducts(): Promise<PublicProduct[]> {
  const rows = await orDefaults<Omit<PublicProduct, "soldOut">[]>(
    readProducts,
    DEFAULT_PRODUCTS.filter((p) => p.active),
  );
  // Added after the cache, which outlives a deployment, so a new sold-out list applies at once.
  return rows.map((r) => ({ ...r, soldOut: isSoldOut(r.id) }));
}

const readZones = unstable_cache(
  async (): Promise<ZoneRule[]> => db.select().from(schema.deliveryZones).orderBy(asc(schema.deliveryZones.sortOrder)),
  ["delivery-zones-v2"],
  { tags: [CACHE_TAGS.catalog], revalidate: 3600 },
);

export const getDeliveryZones = () => orDefaults<ZoneRule[]>(readZones, DEFAULT_DELIVERY_ZONES);

const readSettings = unstable_cache(
  async (): Promise<PublicSettings> => {
    const [s] = await db.select().from(schema.siteSettings).where(eq(schema.siteSettings.id, 1));
    if (!s) return DEFAULT_SETTINGS;
    const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = s;
    // Wrong-variant contact addresses bounce (Gmail 550); never publish
    // them — the correct inbox is timberflame84@gmail.com (no "and").
    if (rest.contactEmail && /timberandflame(84|86)@gmail\.com/i.test(rest.contactEmail)) {
      rest.contactEmail = DEFAULT_SETTINGS.contactEmail;
    }
    return rest;
  },
  ["site-settings-v4"],
  { tags: [CACHE_TAGS.settings], revalidate: 3600 },
);

export const getSettings = () => orDefaults<PublicSettings>(readSettings, DEFAULT_SETTINGS);
