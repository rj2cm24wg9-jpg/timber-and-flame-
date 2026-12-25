"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { QuantityStepper } from "./quantity-stepper";
import { basket, useBasket } from "./cart/cart-store";

type Item = { id: string; name: string; soldOut: boolean };

/**
 * "Add" button that turns into a quantity box once the item is in the basket,
 * so what's on the page always matches what's in the basket.
 */
export function AddControl({ product, size = "full" }: { product: Item; size?: "full" | "board" }) {
  const quantity = useBasket()[product.id] ?? 0;
  const addRef = useRef<HTMLButtonElement>(null);
  const plusRef = useRef<HTMLButtonElement>(null);
  // Keep keyboard focus in place when the button and the quantity box swap over.
  const swapped = useRef(false);
  const inBasket = quantity > 0;
  useEffect(() => {
    if (!swapped.current) return;
    swapped.current = false;
    (inBasket ? plusRef : addRef).current?.focus({ preventScroll: true });
  }, [inBasket]);

  if (product.soldOut) {
    return size === "board" ? (
      <p className="text-ink-soft font-bold">Sold out</p>
    ) : (
      <p className="btn bg-paint-100 w-full">Sold out for now</p>
    );
  }

  function set(next: number) {
    if (next < 1 || quantity === 0) swapped.current = true;
    basket.set(product.id, next);
  }

  return (
    <div className={size === "full" ? "flex flex-wrap items-center gap-x-5 gap-y-3" : "contents"}>
      {inBasket ? (
        <>
          <QuantityStepper value={quantity} min={0} onChange={set} label={product.name} plusRef={plusRef} compact={size === "board"} />
          {size === "full" && (
            <Link href="/basket" className="link py-2">
              Go to basket
            </Link>
          )}
        </>
      ) : (
        <button
          ref={addRef}
          type="button"
          onClick={() => set(1)}
          className={`btn btn-primary ${size === "full" ? "w-full max-w-full sm:w-auto sm:min-w-56" : "min-h-12 px-5"}`}
          aria-label={size === "board" ? `Add ${product.name} to basket` : undefined}
        >
          {size === "board" ? "Add" : "Add to basket"}
        </button>
      )}
      <span className="sr-only" role="status">
        {inBasket ? `${quantity} in your basket: ${product.name}` : ""}
      </span>
    </div>
  );
}
