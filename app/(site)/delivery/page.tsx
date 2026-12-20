import type { Metadata } from "next";
import Link from "next/link";
import { DeliveryCards, Eyebrow, FinalCta } from "@/components/sections";
import { getDeliveryZones, getSettings } from "@/lib/catalog";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Firewood Delivery in Crieff & Surrounding Areas",
  description:
    "Free firewood and kindling delivery anywhere in Crieff. Timber & Flame also delivers to surrounding areas of Perthshire — a small delivery charge applies.",
  alternates: { canonical: "/delivery" },
  openGraph: { url: "/delivery" },
};

export default async function DeliveryPage() {
  const [zones, settings] = await Promise.all([getDeliveryZones(), getSettings()]);
  const outsideTbc = zones.some((z) => z.enabled && z.chargePence === null);

  return (
    <>
      <section className="slats text-cream-100">
        <div className="container-site py-10 md:py-14">
          <Eyebrow tone="light">Delivery</Eyebrow>
          <h1 className="mt-2 text-4xl font-bold md:text-5xl">Firewood delivery in Crieff</h1>
          <p className="text-cream-200/85 mt-3 max-w-2xl text-lg">Free delivery anywhere in Crieff. Surrounding areas are available too.</p>
        </div>
      </section>

      <section className="container-site py-12 md:py-16">
        <DeliveryCards zones={zones} />

        <div className="mt-12 grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold">How it works</h2>
            <ol className="mt-5 space-y-4">
              {[
                ["Choose your bags", "Add firewood, kindling or road salt to your basket."],
                ["Enter your address", "Your postcode tells us which delivery option applies — you'll see it before you order."],
                ["Place your order", "You'll get an order number straight away."],
                ["We get in touch", "Timber & Flame will contact you to arrange your delivery."],
              ].map(([t, d], i) => (
                <li key={t} className="flex gap-4">
                  <span className="label bg-ember-700 grid h-9 w-9 shrink-0 place-items-center rounded-full text-lg text-white">
                    {i + 1}
                  </span>
                  <span>
                    <strong className="block">{t}</strong>
                    <span className="text-ink-soft">{d}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          <div className="bg-cream-50 ring-ink/10 rounded-xl p-6 ring-1">
            <h2 className="text-2xl font-bold">Outside Crieff?</h2>
            <p className="text-ink-soft mt-3">
              We deliver to surrounding areas for a small delivery charge.
              {outsideTbc
                ? " You can place your order online and we'll confirm the delivery charge with you before anything is delivered."
                : " The charge is shown in your basket once you enter your postcode."}
            </p>
            <p className="text-ink-soft mt-3">Not sure if we cover your area? Just ask.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/shop" className="btn btn-primary">
                Start an order
              </Link>
              <a href={`tel:${settings.phoneE164}`} className="btn btn-outline">
                Call {settings.phoneDisplay}
              </a>
            </div>
          </div>
        </div>
      </section>

      <FinalCta phoneDisplay={settings.phoneDisplay} phoneE164={settings.phoneE164} />
    </>
  );
}
