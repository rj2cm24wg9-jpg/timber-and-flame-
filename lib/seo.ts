import { BRAND } from "@/config/business";
import type { PublicProduct, PublicSettings } from "./catalog";
import type { Metadata } from "next";
import { siteUrl } from "./site";

const SHARE_IMAGE = {
  url: "/og.jpg",
  width: 1200,
  height: 630,
  alt: "Timber & Flame Firewood: logs, kindling and road salt, delivered in Crieff",
};

/**
 * What Facebook, WhatsApp and others show for a link. Next replaces a parent's
 * openGraph rather than merging it, so every page needs the full set.
 */
export function shareTags(path: string, image?: string | null): Pick<Metadata, "openGraph" | "twitter"> {
  const images = image ? [{ url: image }] : [SHARE_IMAGE];
  return {
    openGraph: { type: "website", locale: "en_GB", siteName: BRAND.name, url: path, images },
    twitter: { card: "summary_large_image", images },
  };
}

const absolute = (path: string) => (path.startsWith("/") ? siteUrl() + path : path);

function offer(p: PublicProduct) {
  return {
    "@type": "Offer",
    price: (p.pricePence / 100).toFixed(2),
    priceCurrency: "GBP",
    availability: `https://schema.org/${p.soldOut ? "OutOfStock" : "InStock"}`,
    url: absolute(`/shop/${p.id}`),
    seller: { "@id": `${siteUrl()}/#business` },
  };
}

/**
 * schema.org LocalBusiness for Google. Only facts we actually know are
 * included — no invented street address, hours or ratings.
 */
export function localBusinessJsonLd(settings: PublicSettings, products: PublicProduct[]) {
  const url = siteUrl();
  const prices = products.map((p) => p.pricePence / 100);
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${url}/#business`,
    name: BRAND.name,
    alternateName: BRAND.shortName,
    slogan: BRAND.tagline,
    description: `Firewood, kindling and road salt supplied in ${BRAND.serviceAreaSummary}, with delivery in Crieff included in the price and a local honesty stand.`,
    url,
    telephone: settings.phoneE164,
    ...(settings.contactEmail ? { email: settings.contactEmail } : {}),
    image: [absolute("/images/stand.jpg"), absolute("/images/net-bags.jpg")],
    logo: absolute("/images/logo.png"),
    address: {
      "@type": "PostalAddress",
      ...(settings.addressLine ? { streetAddress: settings.addressLine } : {}),
      addressLocality: BRAND.town,
      addressRegion: BRAND.region,
      addressCountry: BRAND.country,
    },
    areaServed: [
      { "@type": "City", name: "Crieff" },
      { "@type": "AdministrativeArea", name: "Perthshire" },
    ],
    ...(prices.length ? { priceRange: `£${Math.min(...prices)}–£${Math.max(...prices)}` } : {}),
    currenciesAccepted: "GBP",
  };
}

export function productJsonLd(p: PublicProduct) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    description: p.shortDescription,
    ...(p.image ? { image: [absolute(p.image)] } : {}),
    offers: offer(p),
  };
}

export function breadcrumbJsonLd(trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: absolute(t.path) })),
  };
}

/** Serialise JSON-LD safely (prevents `</script>` breaking out). */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
