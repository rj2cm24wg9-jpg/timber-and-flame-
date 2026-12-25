import Image from "next/image";
import Link from "next/link";
import pickup from "@/public/images/pickup-load.jpg";
import bulk from "@/public/images/bulk-bag-of-logs.jpg";
import net from "@/public/images/firewood-bags.jpg";
import { describe } from "@/lib/products";
import { formatPenceShort } from "@/lib/money";
import type { PublicProduct } from "@/lib/catalog";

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
      text: "A big builder's-style bag of logs for a wood burner, fireplace or fire pit.",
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
          {sizes.map((s) => {
            const from = Math.min(...s.items.map((p) => p.pricePence));
            const target = s.items.length === 1 ? `/shop/${s.items[0].id}` : `/shop#${s.items[0].id}`;
            return (
              <li key={s.title}>
                <Image
                  src={s.image}
                  alt={s.alt}
                  placeholder="blur"
                  sizes="(min-width: 768px) 380px, 100vw"
                  className="aspect-[4/3] w-full rounded-md object-cover"
                />
                <div className="mt-4 flex items-baseline justify-between gap-3">
                  <h3 className="text-2xl">
                    <Link href={target} className="underline-offset-4 hover:underline">
                      {s.title}
                    </Link>
                  </h3>
                  <p>
                    {s.items.length > 1 && "from "}
                    <span className="price text-2xl">{formatPenceShort(from)}</span>
                  </p>
                </div>
                <p className="mt-2">{s.text}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
