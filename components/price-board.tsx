import Link from "next/link";
import { AddControl } from "./add-control";
import { BoardTotal } from "./board-total";
import { describe } from "@/lib/products";
import { formatPenceShort } from "@/lib/money";
import type { PublicProduct } from "@/lib/catalog";

/** The coloured stripes beside each line on the stand's printed price board. */
export const STRIPE: Record<string, string> = {
  green: "bg-twine",
  orange: "bg-amber",
  blue: "bg-salt",
  red: "bg-net-600",
};

/** The stand's price board, except you can order from it. */
export function PriceBoard({ products }: { products: PublicProduct[] }) {
  return (
    <section aria-labelledby="board-heading" className="text-ink border-paint-950 rounded-md border-[6px] bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 px-4 pt-4 pb-3 sm:px-5">
        <h2 id="board-heading" className="text-2xl">
          Price board
        </h2>
        <p className="text-base">Delivery in Crieff included</p>
      </div>
      <ul className="divide-line border-line divide-y border-t">
        {products.map((p) => {
          const d = describe(p);
          return (
            <li
              key={p.id}
              className="relative flex min-h-16 flex-wrap items-center gap-x-2.5 py-1 pr-2.5 pl-[18px] sm:gap-x-4 sm:pr-4 sm:pl-6"
            >
              <span className={`absolute inset-y-0 left-0 w-2 ${STRIPE[p.accent] ?? "bg-net-600"}`} aria-hidden />
              <div className="min-w-0 flex-1 basis-full py-0.5 min-[19rem]:basis-0">
                <Link href={`/shop/${p.id}`} className="leading-tight font-bold underline-offset-4 hover:underline">
                  {d.title}
                </Link>
                <p className="text-ink-soft text-base leading-snug">{d.detail}</p>
              </div>
              <p className={`price text-[1.375rem] sm:text-[1.75rem] ${p.soldOut ? "text-ink-soft font-normal" : ""}`}>
                {formatPenceShort(p.pricePence)}
              </p>
              <div className="ml-auto flex min-w-[6.75rem] shrink-0 items-center justify-end sm:w-36">
                <AddControl product={p} size="board" />
              </div>
            </li>
          );
        })}
      </ul>
      <BoardTotal prices={Object.fromEntries(products.map((p) => [p.id, p.pricePence]))} />
    </section>
  );
}
