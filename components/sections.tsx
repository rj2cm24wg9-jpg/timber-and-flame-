import Image from "next/image";
import standPhoto from "@/public/images/stand.jpg";
import { formatPence } from "@/lib/money";
import type { ZoneRule } from "@/lib/delivery";
import type { PublicSettings } from "@/lib/catalog";
import { PhoneIcon } from "./icons";

/** Page title on the stand's painted slats, under its roof. */
export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="slats">
      <div className="roof-edge" aria-hidden />
      <div className="container-site py-9 md:py-14">
        <h1 className="max-w-3xl text-4xl md:text-5xl">{title}</h1>
        {children && <div className="mt-5 max-w-2xl text-xl">{children}</div>}
      </div>
    </div>
  );
}

/** Plain-English wording for a zone's charge. Never invents a figure. */
export function zoneChargeText(z: Pick<ZoneRule, "chargePence">): string {
  if (z.chargePence === 0) return "Included in the price";
  if (z.chargePence === null) return "We'll confirm the cost with you";
  return formatPence(z.chargePence);
}

export function DeliveryTable({ zones }: { zones: ZoneRule[] }) {
  return (
    <dl className="divide-line border-line divide-y border-y">
      {zones
        .filter((z) => z.enabled)
        .map((z) => (
          <div key={z.id} className="grid gap-x-6 py-4 sm:grid-cols-[1fr_1.4fr]">
            <dt className="font-display text-xl font-bold">{z.name}</dt>
            <dd>
              <strong>{zoneChargeText(z)}</strong>
              {z.description && <span className="block">{z.description}</span>}
            </dd>
          </div>
        ))}
    </dl>
  );
}

export function HonestyStand({ settings }: { settings: PublicSettings }) {
  return (
    <section aria-labelledby="stand-heading" className="bg-white">
      <div className="container-site grid items-center gap-8 py-14 md:grid-cols-2 md:gap-14 md:py-20">
        <Image
          src={standPhoto}
          alt="Our honesty stand: a grey slatted wooden shelter with red net bags of logs inside, blue bags of salt on a shelf and a red cash box on the post"
          sizes="(min-width: 768px) 560px, 100vw"
          className="aspect-square w-full rounded-md object-cover object-top md:aspect-[4/5]"
          placeholder="blur"
        />
        <div>
          <h2 id="stand-heading" className="text-3xl md:text-4xl">
            Only need a bag? Stop at our honesty stand
          </h2>
          <p className="mt-4">
            It&apos;s stocked with net bags of firewood, kindling and road salt. Take what you need, then leave cash in the box, pay by bank
            transfer or scan the code on the stand.
          </p>
          <p className="mt-4">
            {settings.standLocation ? (
              <>
                <strong>Where to find it:</strong> {settings.standLocation}
              </>
            ) : (
              <>
                <strong>Where to find it:</strong> it&apos;s in Crieff. Call and we&apos;ll point you to it.
              </>
            )}
          </p>
          <p className="mt-4">
            Prices at the stand are on the board there. Prices on this website include delivery in Crieff, so they can be different.
          </p>
          <a href={`tel:${settings.phoneE164}`} className="btn btn-outline mt-6">
            <PhoneIcon className="h-5 w-5" /> Call {settings.phoneDisplay}
          </a>
        </div>
      </div>
    </section>
  );
}
