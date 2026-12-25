import type { Metadata } from "next";
import Link from "next/link";
import { ProductPanel } from "@/components/product-panel";
import { PageHeader } from "@/components/sections";
import { getActiveProducts, getSettings } from "@/lib/catalog";
import { groupProducts } from "@/lib/products";
import { shareTags } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Buy logs, kindling and road salt",
  description:
    "Order seasoned firewood by the net bag, bulk bag or pickup load, plus kindling and road salt. Clear prices with delivery in Crieff included.",
  alternates: { canonical: "/shop" },
  ...shareTags("/shop"),
};

export default async function ShopPage() {
  const [products, settings] = await Promise.all([getActiveProducts(), getSettings()]);
  const groups = groupProducts(products);
  const sections = [
    {
      id: "fully-seasoned",
      heading: "Fully seasoned logs",
      blurb: "Dried for longer, so they light more easily. Choose these to use soon.",
      wide: true,
      groups: groups.filter((g) => g.seasoning === "full"),
    },
    {
      id: "part-seasoned",
      heading: "Part-seasoned logs",
      blurb: "Cheaper, because they need more time to dry before they burn well. Choose these if you have somewhere to store them.",
      wide: true,
      groups: groups.filter((g) => g.seasoning === "part"),
    },
    { id: "bags", heading: "Bags, kindling and salt", blurb: null, wide: false, groups: groups.filter((g) => g.seasoning === null) },
  ].filter((s) => s.groups.length > 0);

  return (
    <>
      <PageHeader title="Shop firewood, kindling and salt">
        <p>
          Every price includes delivery in Crieff.{" "}
          <Link href="/delivery" className="font-bold underline underline-offset-4">
            Outside Crieff?
          </Link>
        </p>
      </PageHeader>

      <div className="container-site space-y-14 py-10 md:py-14">
        {sections.map((s, si) => (
          <section key={s.id} aria-labelledby={s.id}>
            <h2 id={s.id} className="text-3xl md:text-4xl">
              {s.heading}
            </h2>
            {s.blurb && (
              <p className="mt-2 max-w-2xl">
                {s.blurb}{" "}
                <Link href="/guide" className="link">
                  Help me choose
                </Link>
              </p>
            )}
            <div className={`mt-6 grid gap-6 ${s.wide ? "" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
              {s.groups.map((g, i) => (
                <ProductPanel key={g.key} group={g} wide={s.wide} preload={si === 0 && i === 0} />
              ))}
            </div>
          </section>
        ))}
        <p className="text-xl">
          {sections.length === 0
            ? "Nothing is available to order online right now. Call "
            : "Need a bigger order, or have a question? Call "}
          <a className="link" href={`tel:${settings.phoneE164}`}>
            {settings.phoneDisplay}
          </a>
          .
        </p>
      </div>
    </>
  );
}
