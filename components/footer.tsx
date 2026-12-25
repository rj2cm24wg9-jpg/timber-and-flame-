import Link from "next/link";
import { Logo } from "./logo";
import { PhoneIcon } from "./icons";
import { BRAND } from "@/config/business";
import { NAV } from "@/lib/site";
import type { PublicSettings } from "@/lib/catalog";

export function Footer({ settings }: { settings: PublicSettings }) {
  const links = [
    ...NAV,
    { href: "/basket", label: "Basket" },
    { href: "/ordering", label: "Ordering and cancelling" },
    { href: "/privacy", label: "Privacy" },
  ];
  return (
    <footer className="no-print bg-paint-900 pb-24 text-white md:pb-0">
      <div className="container-site grid gap-10 py-14 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <Logo tone="light" className="h-24 w-auto" />
          <p className="mt-4 max-w-xs">Thank you for supporting a small local business, and keep warm.</p>
        </div>
        <div>
          <h2 className="text-xl">Order by phone</h2>
          <address className="mt-3 not-italic">
            <a href={`tel:${settings.phoneE164}`} className="price inline-flex items-center gap-2 py-1 text-2xl hover:underline">
              <PhoneIcon className="h-6 w-6" /> {settings.phoneDisplay}
            </a>
            {settings.contactEmail && (
              <a href={`mailto:${settings.contactEmail}`} className="block py-1 break-words underline underline-offset-4">
                {settings.contactEmail}
              </a>
            )}
            <p className="py-1">
              {settings.addressLine && <>{settings.addressLine}, </>}
              {BRAND.town}, {BRAND.region}
            </p>
          </address>
        </div>
        <nav aria-label="Footer">
          <h2 className="text-xl">Find your way</h2>
          <ul className="mt-3 columns-2">
            {links.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="inline-block py-1.5 underline-offset-4 hover:underline">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="container-site">
        <p className="border-paint-700 border-t py-5 text-base">
          © {new Date().getFullYear()} {BRAND.name}
        </p>
      </div>
    </footer>
  );
}
