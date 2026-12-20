"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BasketIcon, PhoneIcon } from "./icons";
import { basketCount, useBasket } from "./cart/cart-store";
import { formatPence } from "@/lib/money";

/**
 * Sticky bottom bar on phones: Call + Shop/Basket are always one tap away.
 * Hidden on the basket page (which has its own submit button) and admin.
 */
export function MobileActionBar({ phoneE164, prices }: { phoneE164: string; prices: Record<string, number> }) {
  const pathname = usePathname();
  const b = useBasket();
  const count = basketCount(b);
  if (pathname.startsWith("/basket") || pathname.startsWith("/order")) return null;

  const subtotal = Object.entries(b).reduce((s, [id, q]) => s + (prices[id] ?? 0) * q, 0);

  return (
    <div className="bg-char-900/97 fixed inset-x-0 bottom-0 z-40 border-t border-black/20 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(0,0,0,.25)] md:hidden">
      <div className="grid grid-cols-[auto_1fr] gap-2">
        <a href={`tel:${phoneE164}`} className="btn btn-outline-light min-h-12 px-4" aria-label="Call Timber & Flame">
          <PhoneIcon className="h-5 w-5" />
          Call
        </a>
        {count > 0 ? (
          <Link href="/basket" className="btn btn-primary min-h-12">
            <BasketIcon className="h-5 w-5" />
            Basket ({count}) · {formatPence(subtotal)}
          </Link>
        ) : (
          <Link href="/shop" className="btn btn-primary min-h-12">
            Shop now
          </Link>
        )}
      </div>
    </div>
  );
}
