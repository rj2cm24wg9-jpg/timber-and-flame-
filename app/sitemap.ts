import type { MetadataRoute } from "next";
import { getActiveProducts } from "@/lib/catalog";
import { siteUrl } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getActiveProducts();
  const paths = [
    "",
    "/shop",
    ...products.map((p) => `/shop/${p.id}`),
    "/delivery",
    "/guide",
    "/about",
    "/contact",
    "/ordering",
    "/privacy",
  ];
  return paths.map((path) => ({ url: `${siteUrl()}${path}` }));
}
