import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/sections";
import { PhoneIcon } from "@/components/icons";
import { getSettings } from "@/lib/catalog";
import { BRAND } from "@/config/business";
import { shareTags } from "@/lib/seo";

export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: "Contact us",
    description: `Call Timber & Flame Firewood on ${s.phoneDisplay} to order logs, kindling or road salt in Crieff, Perthshire, or order online.`,
    alternates: { canonical: "/contact" },
    ...shareTags("/contact"),
  };
}

export default async function ContactPage() {
  const s = await getSettings();
  const rows = [
    s.contactEmail && {
      label: "Email",
      value: (
        <a href={`mailto:${s.contactEmail}`} className="link break-words">
          {s.contactEmail}
        </a>
      ),
    },
    s.openingHours && { label: "Opening hours", value: <span className="whitespace-pre-line">{s.openingHours}</span> },
    { label: "Based in", value: `${s.addressLine ? `${s.addressLine}, ` : ""}${BRAND.town}, ${BRAND.region}` },
    { label: "Honesty stand", value: s.standLocation ?? "In Crieff. Call and we'll point you to it." },
  ].filter((r) => !!r);

  return (
    <>
      <PageHeader title="Get in touch">
        <p>Calling is quickest. If we miss you, leave your name and number.</p>
      </PageHeader>
      <div className="container-site grid gap-10 py-12 md:grid-cols-[1.2fr_1fr] md:gap-14 md:py-16">
        <div>
          <a href={`tel:${s.phoneE164}`} className="price block text-[2.5rem] hover:underline sm:text-6xl">
            {s.phoneDisplay}
          </a>
          <a href={`tel:${s.phoneE164}`} className="btn btn-primary mt-6">
            <PhoneIcon className="h-5 w-5" /> Call us
          </a>
          <dl className="divide-line border-line mt-10 divide-y border-y">
            {rows.map((r) => (
              <div key={r.label} className="grid gap-x-6 py-4 sm:grid-cols-[10rem_1fr]">
                <dt className="font-bold">{r.label}</dt>
                <dd className="min-w-0">{r.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="sheet self-start p-6 md:p-8">
          <h2 className="text-2xl">Want to place an order?</h2>
          <p className="mt-3">
            It&apos;s quickest online. Prices include delivery in Crieff, and we&apos;ll contact you to arrange a time.
          </p>
          <Link href="/shop" className="btn btn-outline mt-6">
            Shop firewood
          </Link>
          <h2 className="mt-9 text-2xl">Already ordered?</h2>
          <p className="mt-3">Have your order number to hand when you call. It starts with TF.</p>
        </div>
      </div>
    </>
  );
}
