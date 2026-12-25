import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/sections";
import { SEASONING_NOTE, WOOD_NOTE } from "@/config/advice";
import { getSettings } from "@/lib/catalog";
import { shareTags } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Which firewood do I need? Seasoned, softwood and hardwood",
  description:
    "Fully seasoned or part-seasoned, softwood or hardwood: a short, plain guide to choosing, storing and burning logs from Timber & Flame in Crieff.",
  alternates: { canonical: "/guide" },
  ...shareTags("/guide"),
};

export default async function GuidePage() {
  const settings = await getSettings();
  return (
    <>
      <PageHeader title="Which wood do you need?">
        <p>Two questions settle it: when do you want to burn it, and how do you like your fire?</p>
      </PageHeader>

      <div className="container-site py-12 md:py-16">
        <section aria-labelledby="when">
          <h2 id="when" className="text-3xl md:text-4xl">
            When do you want to burn it?
          </h2>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {[
              { heading: "Soon", note: SEASONING_NOTE.full, href: "/shop#fully-seasoned", link: "See fully seasoned logs" },
              {
                heading: "Later, after storing it",
                note: SEASONING_NOTE.part,
                href: "/shop#part-seasoned",
                link: "See part-seasoned logs",
              },
            ].map((o) => (
              <div key={o.heading} className="sheet p-6 md:p-8">
                <h3 className="text-2xl">{o.heading}</h3>
                <p className="mt-3">
                  <strong>{o.note.title}.</strong> {o.note.text}
                </p>
                <Link href={o.href} className="link mt-4 inline-block">
                  {o.link}
                </Link>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="fire" className="mt-14">
          <h2 id="fire" className="text-3xl md:text-4xl">
            Softwood or hardwood?
          </h2>
          <div className="sheet mt-6 overflow-x-auto">
            <table className="w-full table-fixed text-left">
              <thead>
                <tr className="border-line border-b">
                  <td className="w-[27%] p-2 sm:w-1/4 sm:p-4" />
                  <th scope="col" className="font-display px-2 py-3 text-base min-[23rem]:text-lg sm:p-4 sm:text-xl">
                    Softwood
                  </th>
                  <th scope="col" className="font-display px-2 py-3 text-base min-[23rem]:text-lg sm:p-4 sm:text-xl">
                    Hardwood
                  </th>
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {[
                  ["Lighting", "Catches quickly", "Slower to catch"],
                  ["Burning", "Hot and bright, burns faster", "Slow and steady, burns longer"],
                  ["Good for", "Getting a fire going, quick heat", "Keeping a fire in through the evening"],
                ].map(([label, soft, hard]) => (
                  <tr key={label}>
                    <th scope="row" className="px-2 py-3 align-top sm:p-4">
                      {label}
                    </th>
                    <td className="px-2 py-3 align-top sm:p-4">{soft}</td>
                    <td className="px-2 py-3 align-top sm:p-4">{hard}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 max-w-2xl">
            Plenty of people use both: softwood and kindling to start, hardwood once it&apos;s going. {WOOD_NOTE.softwood.title} on its own
            is fine too, as long as it&apos;s dry.
          </p>
        </section>

        <section aria-labelledby="storing" className="mt-14 grid gap-10 md:grid-cols-2 md:gap-14">
          <div>
            <h2 id="storing" className="text-3xl">
              Storing your logs
            </h2>
            <ul className="mt-4 list-disc space-y-2.5 pl-6">
              <li>Keep them off the ground, on a pallet or some spare timber.</li>
              <li>Cover the top to keep rain off, but leave the sides open so air can get through.</li>
              <li>Don&apos;t wrap the stack in plastic. It traps the damp.</li>
              <li>Bring a few days&apos; worth indoors before you burn it, well away from the stove.</li>
            </ul>
          </div>
          <div>
            <h2 className="text-3xl">Telling when they&apos;re dry</h2>
            <ul className="mt-4 list-disc space-y-2.5 pl-6">
              <li>Dry logs feel lighter, and often have cracks at the ends.</li>
              <li>Knock two together: dry logs ring, damp ones thud.</li>
              <li>To be sure, split a log and test the fresh face with a moisture meter. You want 20% or less.</li>
              <li>Hissing or a lot of smoke usually means the wood is still damp.</li>
            </ul>
          </div>
        </section>

        <section aria-labelledby="safely" className="bg-pine-100 mt-14 rounded-md p-6 md:p-8">
          <h2 id="safely" className="text-2xl">
            Burning safely
          </h2>
          <p className="mt-3 max-w-3xl">
            Have your chimney or flue swept at least once a year, keep some ventilation in the room, and make sure you have a working carbon
            monoxide alarm. Homes in Scotland with a stove or open fire are required to have one.
          </p>
        </section>

        <p className="mt-12 text-xl">
          Still not sure? Call{" "}
          <a href={`tel:${settings.phoneE164}`} className="link">
            {settings.phoneDisplay}
          </a>{" "}
          and tell us what you&apos;re burning it in.
        </p>
      </div>
    </>
  );
}
