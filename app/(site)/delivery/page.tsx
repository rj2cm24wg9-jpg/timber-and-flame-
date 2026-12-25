import type { Metadata } from "next";
import Link from "next/link";
import { PostcodeChecker } from "@/components/postcode-checker";
import { DeliveryTable, PageHeader } from "@/components/sections";
import { getDeliveryZones, getSettings } from "@/lib/catalog";
import { isStripeConfigured } from "@/lib/stripe";
import { shareTags } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Firewood delivery in Crieff and nearby",
  description:
    "Delivery in Crieff is included in the price of our logs, kindling and road salt. Outside Crieff, check your postcode or call and we'll confirm the cost.",
  alternates: { canonical: "/delivery" },
  ...shareTags("/delivery"),
};

export default async function DeliveryPage() {
  const [zones, settings] = await Promise.all([getDeliveryZones(), getSettings()]);
  const card = isStripeConfigured();
  const steps = [
    ["Choose what you need", "Add logs, kindling or salt to your basket."],
    ["Tell us where to bring it", "In Crieff, delivery is included. Further out, we'll confirm the cost with you before we deliver."],
    [
      "Place your order",
      card ? "Pay by card, or order now and pay later." : "You get an order number straight away. Nothing is paid online.",
    ],
    ["We get in touch", card ? "We'll agree a delivery time with you." : "We'll agree a delivery time and how you'd like to pay."],
  ];

  return (
    <>
      <PageHeader title="Firewood delivery in Crieff and nearby">
        <p>In Crieff, delivery is already in the price. Further out, we&apos;ll confirm the cost with you first.</p>
      </PageHeader>

      <div className="container-site grid gap-12 py-12 md:grid-cols-2 md:gap-14 md:py-16">
        <div className="space-y-8">
          <PostcodeChecker zones={zones} phoneDisplay={settings.phoneDisplay} phoneE164={settings.phoneE164} />
          <DeliveryTable zones={zones} />
        </div>
        <div>
          <h2 className="text-3xl">How it works</h2>
          <ol className="mt-6 space-y-6">
            {steps.map(([title, text], i) => (
              <li key={title} className="grid grid-cols-[2.5rem_1fr]">
                <span className="price pt-0.5 text-2xl" aria-hidden>
                  {i + 1}
                </span>
                <div>
                  <h3 className="text-xl">{title}</h3>
                  <p className="mt-1">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-8">
            Pickup loads arrive loose rather than bagged, and we stack them when we deliver. If access is tight, or you&apos;d like them in
            a particular spot, say so in the notes when you order.
          </p>
          <Link href="/shop" className="btn btn-primary mt-7">
            Shop firewood
          </Link>
        </div>
      </div>
    </>
  );
}
