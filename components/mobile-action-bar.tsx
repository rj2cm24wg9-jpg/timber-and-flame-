"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BasketIcon, PhoneIcon } from "./icons";
import { useBasket } from "./cart/cart-store";
import { formatPenceShort } from "@/lib/money";

/**
 * Sticky bottom bar on phones: calling and the basket are always one tap away.
 * Hidden on the basket and order pages, which have their own buttons.
 */
export function MobileActionBar({ phoneE164, prices }: { phoneE164: string; prices: Record<string, number> }) {
  const pathname = usePathname();
  const lines = Object.entries(useBasket()).filter(([id]) => id in prices);
  if (pathname.startsWith("/basket") || pathname.startsWith("/order")) return null;

  const count = lines.reduce((s, [, q]) => s + q, 0);
  const subtotal = lines.reduce((s, [id, q]) => s + prices[id] * q, 0);

  return (
    <section
      aria-label="Call or check out"
      className="border-line no-print fixed inset-x-0 bottom-0 z-30 border-t bg-white px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
        <a href={`tel:${phoneE164}`} className="btn btn-outline min-h-12 px-[14px]">
          <PhoneIcon className="h-5 w-5" />
          Call
        </a>
        {count > 0 ? (
          <Link href="/basket" className="btn btn-primary min-h-12 px-[10px]">
            <BasketIcon className="h-5 w-5" />
            Check out, {formatPenceShort(subtotal)}
          </Link>
        ) : (
          <Link href="/shop" className="btn btn-primary min-h-12 px-[10px]">
            Shop firewood
          </Link>
        )}
      </div>
    </section>
  );
}
