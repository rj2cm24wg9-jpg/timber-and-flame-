import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/sections";
import { BRAND } from "@/config/business";
import { getSettings } from "@/lib/catalog";
import { shareTags } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Ordering and cancelling",
  description: "How orders with Timber & Flame Firewood work, how to cancel, and what happens if something isn't right.",
  alternates: { canonical: "/ordering" },
  ...shareTags("/ordering"),
};

export default async function OrderingPage() {
  const s = await getSettings();
  const contact = (
    <>
      call{" "}
      <a href={`tel:${s.phoneE164}`} className="link whitespace-nowrap">
        {s.phoneDisplay}
      </a>
      {s.contactEmail && (
        <>
          {" "}
          or email{" "}
          <a href={`mailto:${s.contactEmail}`} className="link">
            {s.contactEmail}
          </a>
        </>
      )}
    </>
  );
  return (
    <>
      <PageHeader title="Ordering and cancelling" />
      <div className="container-site py-12 md:py-16">
        <div className="max-w-[42rem] space-y-4 [&_h2]:pt-5 [&_h2]:text-2xl">
          <p>
            You&apos;re buying from {BRAND.name}, {s.addressLine ? `${s.addressLine}, ` : ""}
            {BRAND.town}, {BRAND.region}. To reach us, {contact}.
          </p>
          <h2>Placing an order</h2>
          <p>
            The prices you see are what you pay, with delivery in Crieff included. Outside Crieff, we&apos;ll agree the delivery cost with
            you before we deliver. If you&apos;re not happy with it, you can cancel and pay nothing.
          </p>
          <h2>Changing your mind</h2>
          <p>
            When you order online, you can cancel for any reason, from the moment you order until 14 days after your delivery arrives. To
            cancel, {contact}. Give your name and order number, and tell us you want to cancel.
          </p>
          <p>
            If we&apos;ve already delivered, we&apos;ll arrange with you how the goods come back. We&apos;ll refund what you paid, including
            standard delivery, within 14 days of getting them back. We may take something off if they&apos;ve been used.
          </p>
          <h2>If something isn&apos;t right</h2>
          <p>
            If your order is wrong, damaged or not as described, tell us as soon as you can and we&apos;ll put it right. Nothing on this
            page affects your legal rights.
          </p>
          <p>
            <Link href="/privacy" className="link">
              How we use your details
            </Link>
          </p>
        </div>
      </div>
    </>
  );
}
