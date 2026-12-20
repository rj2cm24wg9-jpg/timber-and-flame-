import { BRAND } from "@/config/business";
import type { PublicProduct, PublicSettings } from "./catalog";
import { siteUrl } from "./site";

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
    description: `Firewood, kindling and road salt supplied in ${BRAND.serviceAreaSummary}, with free delivery in Crieff and a local honesty stand.`,
    url,
    telephone: settings.phoneE164,
    ...(settings.contactEmail ? { email: settings.contactEmail } : {}),
    image: [`${url}/images/honesty-stand.jpg`, `${url}/images/firewood-bags.jpg`],
    logo: `${url}/images/logo.png`,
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
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Firewood, kindling and road salt",
      itemListElement: products.map((p) => ({
        "@type": "Offer",
        price: (p.pricePence / 100).toFixed(2),
        priceCurrency: "GBP",
        availability: "https://schema.org/InStock",
        url: `${url}/shop#${p.id}`,
        itemOffered: { "@type": "Product", name: p.name, description: p.shortDescription },
      })),
    },
  };
}

/** Serialise JSON-LD safely (prevents `</script>` breaking out). */
export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
