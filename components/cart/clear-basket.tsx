"use client";

import { useEffect } from "react";
import { basket } from "./cart-store";

/** Empties the basket once an order has been placed. */
export function ClearBasket() {
  useEffect(() => {
    basket.clear();
  }, []);
  return null;
}
