import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import bags from "@/public/images/net-bags.jpg";
import { PriceBoard } from "@/components/price-board";
import { PostcodeChecker } from "@/components/postcode-checker";
import { HonestyStand } from "@/components/sections";
import { SizeGuide } from "@/components/size-guide";
import { PhoneIcon } from "@/components/icons";
import { getActiveProducts, getDeliveryZones, getSettings } from "@/lib/catalog";
import { isStripeConfigured } from "@/lib/stripe";

export const revalidate = 3600;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [products, zones, settings] = await Promise.all([getActiveProducts(), getDeliveryZones(), getSettings()]);

  return (
    <>
      <div className="slats">
        <div className="roof-edge" aria-hidden />
        <div className="container-site grid gap-x-12 gap-y-8 py-8 md:py-12 lg:grid-cols-[1fr_1.12fr] lg:items-start">
          <div className="lg:sticky lg:top-28">
            <h1 className="text-[clamp(2rem,10.5vw,2.5rem)] md:text-6xl">Firewood, delivered in Crieff</h1>
            <p className="mt-5 max-w-lg text-xl">
              Logs by the bag, the bulk bag or the full pickup load, plus kindling and road salt. Order from the board, or give us a call.
            </p>
            <a href={`tel:${settings.phoneE164}`} className="btn btn-outline-light mt-6 hidden sm:inline-flex">
              <PhoneIcon className="h-5 w-5" /> Call {settings.phoneDisplay}
            </a>
            <Image
              src={bags}
              alt="Red net bags of split logs, tied with green twine and stacked on our stand"
              sizes="(min-width: 1024px) 540px, 0px"
              preload
              placeholder="blur"
              className="border-paint-950 mt-8 hidden aspect-[5/3] w-full rounded-md border-[6px] object-cover object-[50%_35%] lg:block"
            />
          </div>
          {products.length > 0 ? (
            <PriceBoard products={products} />
          ) : (
            <p className="sheet text-ink p-6 text-xl">
              Nothing is available to order online right now. Call{" "}
              <a className="link" href={`tel:${settings.phoneE164}`}>
                {settings.phoneDisplay}
              </a>{" "}
              and we&apos;ll help.
            </p>
          )}
        </div>
      </div>

      <section aria-labelledby="delivery-heading" className="container-site grid gap-8 py-14 md:grid-cols-2 md:gap-14 md:py-20">
        <div>
          <h2 id="delivery-heading" className="text-3xl md:text-4xl">
            We bring it to your door
          </h2>
          <p className="mt-4">
            Delivery in Crieff is included in every price on the board. After you order, we get in touch to arrange a time
            {isStripeConfigured() ? "." : ", confirm everything and sort out payment. You don't pay anything online."}
          </p>
          <p className="mt-4">Outside Crieff? Check your postcode, or read more about delivery.</p>
          <Link href="/delivery" className="link mt-4 inline-block">
            How delivery works
          </Link>
        </div>
        <PostcodeChecker zones={zones} phoneDisplay={settings.phoneDisplay} phoneE164={settings.phoneE164} />
      </section>

      <SizeGuide products={products} />
      <HonestyStand settings={settings} />
    </>
  );
}
