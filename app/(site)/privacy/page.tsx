import type { Metadata } from "next";
import { PageHeader } from "@/components/sections";
import { getSettings } from "@/lib/catalog";
import { isStripeConfigured } from "@/lib/stripe";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Timber & Flame Firewood does with the details you give us when you order.",
  alternates: { canonical: "/privacy" },
};

export default async function PrivacyPage() {
  const s = await getSettings();
  const card = isStripeConfigured();
  return (
    <>
      <PageHeader title="Your details and how we use them" />
      <div className="container-site py-12 md:py-16">
        <div className="max-w-[42rem] space-y-4 [&_h2]:pt-5 [&_h2]:text-2xl [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
          <p>
            Timber &amp; Flame Firewood is responsible for the details you give us on this website. We only ask for what we need to deliver
            your order.
          </p>
          <h2>What we collect</h2>
          <p>
            When you order, we keep your name, phone number, email address, delivery address, anything you write in the notes, and what you
            ordered. To stop abuse of the order form, we also check the internet (IP) address it&apos;s sent from. We don&apos;t save that
            with your order.
          </p>
          <h2>What we use it for</h2>
          <ul>
            <li>To deliver your order, and contact you about it.</li>
            <li>To send you an email confirming it.</li>
            <li>To keep the sales records we need for our accounts and tax.</li>
          </ul>
          <p>
            The law lets us do this because we need your details to carry out the order you&apos;ve placed, because we have to keep tax
            records, and because we have a fair business interest in keeping the website safe.
          </p>
          <p>We don&apos;t sell your details, share them for marketing or add you to a mailing list.</p>
          <h2>Who else handles it</h2>
          <p>
            Companies that run parts of the website process details for us: Vercel hosts the site, Neon stores the orders, and Resend and
            Google deliver our emails.
            {card && " If you pay by card, Stripe takes the payment. We never see or store your card number."} Some of these companies may
            process data outside the UK.
          </p>
          <h2>How long we keep it</h2>
          <p>We keep order details for as long as we need them to deal with your order and for our tax records, usually about six years.</p>
          <h2>What&apos;s stored on your device</h2>
          <p>
            Your browser remembers what&apos;s in your basket, and a postcode you&apos;ve checked, so you don&apos;t have to enter them
            again. We don&apos;t use advertising or tracking cookies.
          </p>
          <h2>Your rights</h2>
          <p>
            You can ask for a copy of the details we hold about you, ask us to correct them, or ask us to delete them if we no longer need
            them. You can also object to how we use them, or ask us to limit it. Call{" "}
            <a href={`tel:${s.phoneE164}`} className="link">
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
            . If you&apos;re unhappy with how we&apos;ve handled your details, you can complain to the{" "}
            <a href="https://ico.org.uk/make-a-complaint/" className="link">
              Information Commissioner&apos;s Office
            </a>
            .
          </p>
        </div>
      </div>
    </>
  );
}
