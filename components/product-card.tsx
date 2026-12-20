"use client";

import Link from "next/link";
import { useState } from "react";
import { ProductVisual } from "./product-visual";
import { QuantityStepper } from "./quantity-stepper";
import { CheckIcon } from "./icons";
import { basket, useBasket } from "./cart/cart-store";
import { formatPenceShort } from "@/lib/money";
import type { PublicProduct } from "@/lib/catalog";

const STRIPE: Record<string, string> = {
  green: "bg-moss",
  orange: "bg-amber",
  blue: "bg-sky",
  red: "bg-ember-700",
};

/**
 * Styled after the stand's price board: coloured stripe, condensed caps,
 * big price. Quantity + add are right on the card so ordering is 1–2 taps.
 */
export function ProductCard({ product, priority = false }: { product: PublicProduct; priority?: boolean }) {
  const [qty, setQty] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const inBasket = useBasket()[product.id] ?? 0;

  function add() {
    if (product.soldOut) return;
    basket.add(product.id, qty);
    setJustAdded(true);
    setQty(1);
    window.setTimeout(() => setJustAdded(false), 2200);
  }

  return (
    <article className="group bg-cream-50 shadow-card ring-ink/5 flex flex-col overflow-hidden rounded-xl ring-1">
      <div className="bg-wood-800 relative aspect-[4/3] overflow-hidden">
        <div className={product.soldOut ? "h-full w-full opacity-60 grayscale" : "h-full w-full"}>
          <ProductVisual image={product.image} visual={product.visual} name={product.name} priority={priority} />
        </div>
        {product.soldOut && (
          <p className="bg-ember-700 text-cream-50 absolute top-3 left-3 rounded px-3 py-1 text-sm font-bold tracking-widest uppercase shadow">
            Sold out
          </p>
        )}
      </div>
      <div className="relative flex flex-1 flex-col p-5 pl-7">
        <span className={`absolute inset-y-5 left-0 w-1.5 rounded-r ${STRIPE[product.accent] ?? "bg-ember-700"}`} aria-hidden />
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="label text-ink text-[1.35rem] leading-tight font-semibold tracking-[0.04em]">{product.name}</h3>
            <p className="label text-ink-soft mt-0.5 text-sm">{product.unitLabel === "per bag" ? "1 bag" : product.unitLabel}</p>
          </div>
          <p
            className="label text-ink text-4xl leading-none font-semibold"
            aria-label={`${formatPenceShort(product.pricePence)} ${product.unitLabel}`}
          >
            {formatPenceShort(product.pricePence)}
          </p>
        </div>
        <p className="text-ink-soft mt-3 flex-1">{product.shortDescription}</p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {!product.soldOut && <QuantityStepper value={qty} onChange={setQty} label={product.name} />}
          <button
            type="button"
            onClick={add}
            disabled={product.soldOut}
            className="btn btn-primary flex-1 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60"
            aria-describedby={`status-${product.id}`}
          >
            {product.soldOut ? (
              "SOLD OUT"
            ) : justAdded ? (
              <>
                <CheckIcon className="h-5 w-5" /> Added
              </>
            ) : (
              "Add to basket"
            )}
          </button>
        </div>
        <p id={`status-${product.id}`} className="text-ink-soft mt-3 min-h-6 text-sm" aria-live="polite">
          {product.soldOut && <span className="text-ember-700 font-bold">Sold out — temporarily unavailable.</span>}
          {!product.soldOut && inBasket > 0 && (
            <>
              <span className="text-moss font-semibold">{inBasket} in your basket</span> ·{" "}
              <Link href="/basket" className="text-ember-700 font-semibold underline underline-offset-2">
                Checkout
              </Link>
            </>
          )}
        </p>
      </div>
    </article>
  );
}
