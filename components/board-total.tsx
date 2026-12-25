"use client";

import Link from "next/link";
import { useBasket } from "./cart/cart-store";
import { formatPenceShort } from "@/lib/money";

/** The dark strip along the bottom of the board: a running total once something is added. */
export function BoardTotal({ prices }: { prices: Record<string, number> }) {
  const lines = Object.entries(useBasket()).filter(([id]) => id in prices);
  const total = lines.reduce((s, [id, q]) => s + prices[id] * q, 0);
  return (
    <div className="bg-paint-950 flex min-h-[4.25rem] flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-white sm:px-5">
      {lines.length > 0 ? (
        <>
          <p>
            Your basket <span className="price ml-2 text-2xl">{formatPenceShort(total)}</span>
          </p>
          <Link href="/basket" className="btn btn-light min-h-12">
            Check out
          </Link>
        </>
      ) : (
        <p>Add what you need, then check out. It takes a couple of minutes.</p>
      )}
    </div>
  );
}
