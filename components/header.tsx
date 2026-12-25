"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "./logo";
import { BasketIcon, CloseIcon, MenuIcon, PhoneIcon } from "./icons";
import { useBasket } from "./cart/cart-store";
import { NAV } from "@/lib/site";

export function Header({ phoneDisplay, phoneE164, onSale }: { phoneDisplay: string; phoneE164: string; onSale: string[] }) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const saved = useBasket();
  // A saved basket can hold something that has since been taken off sale.
  const count = onSale.reduce((sum, id) => sum + (saved[id] ?? 0), 0);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  // Close the mobile menu whenever the route changes or Escape is pressed.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 bg-white">
      <div className="container-site flex min-h-[72px] flex-wrap items-center gap-x-[12px] md:min-h-[88px]">
        <Link href="/" className="shrink-0 py-1" aria-label="Timber & Flame Firewood, home page">
          <Logo className="h-[56px] w-auto md:h-[68px]" />
        </Link>

        <nav aria-label="Main" className="ml-6 hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={isActive(n.href) ? "page" : undefined}
                  className={`block px-3 py-2 font-bold decoration-2 underline-offset-8 hover:underline ${isActive(n.href) ? "decoration-net-600 underline" : ""}`}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-[8px]">
          <a
            href={`tel:${phoneE164}`}
            className="hidden items-center gap-2 px-3 py-2 font-bold whitespace-nowrap hover:underline min-[40rem]:inline-flex"
          >
            <PhoneIcon className="h-5 w-5" />
            {phoneDisplay}
          </a>
          <Link
            href="/basket"
            className="btn btn-primary min-h-[48px] px-[14px]"
            aria-label={`Basket, ${count} ${count === 1 ? "item" : "items"}`}
          >
            <BasketIcon className="h-[24px] w-[24px]" />
            <span className="hidden sm:inline">Basket</span>
            {count > 0 && (
              <span className="text-ink grid h-6 min-w-6 place-items-center rounded-full bg-white px-1.5 text-base" aria-hidden>
                {count}
              </span>
            )}
          </Link>
          <button
            ref={toggle}
            type="button"
            className="btn btn-outline min-h-[48px] w-[48px] px-0 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      <nav
        id="mobile-nav"
        aria-label="Mobile"
        hidden={!open}
        className="border-line max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-t bg-white lg:hidden"
      >
        <ul className="container-site divide-line divide-y py-2">
          {[{ href: "/", label: "Home" }, ...NAV].map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                onClick={() => setOpen(false)}
                aria-current={pathname === n.href ? "page" : undefined}
                className="flex min-h-14 items-center text-xl font-bold"
              >
                {n.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
