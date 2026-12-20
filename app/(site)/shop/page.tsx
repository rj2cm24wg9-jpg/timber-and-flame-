import type { Metadata } from "next";
import Link from "next/link";
import { ProductGroups } from "@/components/product-groups";
import { Eyebrow } from "@/components/sections";
import { TruckIcon } from "@/components/icons";
import { getActiveProducts, getSettings } from "@/lib/catalog";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Shop Firewood, Kindling & Road Salt",
  description:
    "Buy seasoned firewood, kindling and road salt online from Timber & Flame in Crieff. Clear per-bag prices and free delivery anywhere in Crieff.",
  alternates: { canonical: "/shop" },
  openGraph: { url: "/shop" },
};

export default async function ShopPage() {
  const [products, settings] = await Promise.all([getActiveProducts(), getSettings()]);
  return (
    <>
      <section className="slats text-cream-100">
        <div className="container-site py-10 md:py-14">
          <Eyebrow tone="light">Shop</Eyebrow>
          <h1 className="mt-2 text-4xl font-bold md:text-5xl">Firewood, kindling &amp; road salt</h1>
          <p className="text-cream-200/85 mt-3 max-w-2xl text-lg">
            Every price includes delivery within Crieff. Choose how many you need and add them to your basket — you&apos;ll see your total before you order.
          </p>
        </div>
      </section>

      <div className="border-ink/10 bg-cream-50 border-b">
        <p className="container-site flex items-center gap-2 py-3 text-sm font-semibold">
          <TruckIcon className="text-ember-700 h-5 w-5" /> Free delivery anywhere in Crieff ·{" "}
          <Link href="/delivery" className="text-ember-700 underline underline-offset-2">
            Outside Crieff?
          </Link>
        </p>
      </div>

      <section aria-label="Products" className="container-site py-10 md:py-14">
        {products.length === 0 ? (
          <p className="bg-cream-50 rounded-lg p-6 text-lg">
            Nothing is available to order online right now. Please call{" "}
            <a className="text-ember-700 font-semibold underline" href={`tel:${settings.phoneE164}`}>
              {settings.phoneDisplay}
            </a>
            .
          </p>
        ) : (
          <ProductGroups products={products} />
        )}
        <div className="mt-10 flex flex-col items-center gap-3 text-center">
          <Link href="/basket" className="btn btn-primary px-10">
            Go to basket
          </Link>
          <p className="text-ink-soft">
            Need a larger amount or have a question? Call{" "}
            <a className="text-ember-700 font-semibold underline underline-offset-2" href={`tel:${settings.phoneE164}`}>
              {settings.phoneDisplay}
            </a>
            .
          </p>
        </div>
      </section>
    </>
  );
}
