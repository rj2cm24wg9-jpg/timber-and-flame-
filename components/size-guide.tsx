import Image from "next/image";
import Link from "next/link";
import pickup from "@/public/images/pickup-load.jpg";
import bulk from "@/public/images/bulk-bag-of-logs.jpg";
import net from "@/public/images/firewood-bags.jpg";
import { describe } from "@/lib/products";
import { formatPenceShort } from "@/lib/money";
import type { PublicProduct } from "@/lib/catalog";

/** The lowest price for each level of seasoning, so a cheap part-seasoned load never stands in for a dry one. */
function prices(items: PublicProduct[]) {
  return (["full", "part", null] as const).flatMap((seasoning) => {
    const matching = items.filter((p) => describe(p).seasoning === seasoning).sort((a, b) => a.pricePence - b.pricePence);
    if (matching.length === 0) return [];
    const label = seasoning === "full" ? "Fully seasoned" : seasoning === "part" ? "Part-seasoned" : matching[0].name;
    return [{ label, product: matching[0], several: matching.length > 1 }];
  });
}

/** The three amounts we sell, side by side, so people can picture what they're getting. */
export function SizeGuide({ products }: { products: PublicProduct[] }) {
  const sizes = [
    {
      title: "Pickup load",
      image: pickup,
      alt: "A pickup truck bed filled to the top with loose split logs",
      text: "The bed of our L200 filled with loose logs. We stack it for you when we deliver.",
      items: products.filter((p) => describe(p).title === "Pickup load"),
    },
    {
      title: "Bulk bag",
      image: bulk,
      alt: "A white bulk bag full of split logs",
      text: "A big builder's-style bag, filled to the top with logs.",
      items: products.filter((p) => describe(p).title === "Bulk bag"),
    },
    {
      title: "Net bag",
      image: net,
      alt: "Red net bags of split logs",
      text: "One bag of seasoned logs, easy to carry in from the car or the doorstep.",
      items: products.filter((p) => p.id === "seasoned-firewood"),
    },
  ].filter((s) => s.items.length > 0);
  if (sizes.length === 0) return null;

  return (
    <section aria-labelledby="size-heading" className="border-line border-t">
      <div className="container-site py-14 md:py-20">
        <div className="max-w-2xl">
          <h2 id="size-heading" className="text-3xl md:text-4xl">
            How much do you need?
          </h2>
          <p className="mt-4">
            Logs come in three amounts. If you&apos;re not sure about seasoned, softwood or hardwood,{" "}
            <Link href="/guide" className="link">
              our short guide
            </Link>{" "}
            explains the difference.
          </p>
        </div>
        <ul className="mt-9 grid gap-x-8 gap-y-10 md:grid-cols-3">
          {sizes.map((s) => (
            <li key={s.title}>
              <Image
                src={s.image}
                alt={s.alt}
                placeholder="blur"
                sizes="(min-width: 768px) 380px, 100vw"
                className="aspect-[4/3] w-full rounded-md object-cover"
              />
              <h3 className="mt-4 text-2xl">{s.title}</h3>
              <p className="mt-2">{s.text}</p>
              <ul className="divide-line border-line mt-3 divide-y border-y">
                {prices(s.items).map(({ label, product, several }) => (
                  <li key={product.id} className="flex items-baseline justify-between gap-3 py-2.5">
                    <Link href={`/shop#${product.id}`} className="link">
                      {label}
                    </Link>
                    <span>
                      {several && "from "}
                      <span className="price text-2xl">{formatPenceShort(product.pricePence)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
