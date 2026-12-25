/** Absolute site URL, used for canonical links, sitemap, emails and Stripe redirects. */
export function siteUrl(): string {
  // A preview must link to itself, never to the live site.
  if (process.env.VERCEL_ENV === "preview") {
    const host = process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
    if (host) return `https://${host}`;
  }
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

export const NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/delivery", label: "Delivery" },
  { href: "/guide", label: "Which wood?" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;
