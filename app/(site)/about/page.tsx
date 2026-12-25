import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import bulk from "@/public/images/bulk-bag-of-logs.jpg";
import { HonestyStand, PageHeader } from "@/components/sections";
import { getSettings } from "@/lib/catalog";
import { shareTags } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "About us, your local firewood supplier",
  description:
    "Timber & Flame is a small firewood business based in Crieff, Perthshire, selling logs, kindling and road salt from an honesty stand and by delivery.",
  alternates: { canonical: "/about" },
  ...shareTags("/about"),
};

export default async function AboutPage() {
  const settings = await getSettings();
  return (
    <>
      <PageHeader title="Quality wood, honest prices">
        <p>It&apos;s on our price board, and it&apos;s how we run the business.</p>
      </PageHeader>

      <div className="container-site grid gap-8 py-12 md:grid-cols-2 md:items-center md:gap-14 md:py-16">
        <div className="space-y-4 text-xl">
          <p>
            Timber &amp; Flame is a small, local firewood business in Crieff. We sell logs, kindling and road salt to homes in the town and
            the surrounding area.
          </p>
          <p>
            Some people stop at our honesty stand for a bag on the way home. Others want a full pickup load brought to the house and
            stacked. We&apos;re happy to do either.
          </p>
          <p>
            We keep the range short and the prices in plain view, and we tell you whether logs are fully seasoned or still need time to dry.
          </p>
          <Link href="/shop" className="btn btn-primary mt-3">
            Shop firewood
          </Link>
        </div>
        <Image
          src={bulk}
          alt="A bulk bag filled to the top with split logs"
          sizes="(min-width: 768px) 560px, 100vw"
          placeholder="blur"
          className="aspect-[4/3] w-full rounded-md object-cover"
        />
      </div>
      <HonestyStand settings={settings} />
    </>
  );
}
