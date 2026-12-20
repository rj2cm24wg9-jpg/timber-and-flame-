import type { Metadata } from "next";
import { BasketCheckout } from "@/components/cart/basket-checkout";
import { getActiveProducts, getDeliveryZones, getSettings } from "@/lib/catalog";
import { isStripeConfigured } from "@/lib/stripe";

export const dynamic = "force-dynamic"; // always fresh prices + payment availability

export const metadata: Metadata = {
  title: "Your Basket & Checkout",
  robots: { index: false, follow: true },
  alternates: { canonical: "/basket" },
};

export default async function BasketPage(props: PageProps<"/basket">) {
  const [products, zones, settings, sp] = await Promise.all([getActiveProducts(), getDeliveryZones(), getSettings(), props.searchParams]);
  return (
    <BasketCheckout
      products={products}
      zones={zones}
      stripeAvailable={isStripeConfigured()}
      payLaterEnabled={settings.payLaterEnabled}
      collectionEnabled={settings.collectionEnabled}
      collectionInstructions={settings.collectionInstructions}
      phoneDisplay={settings.phoneDisplay}
      phoneE164={settings.phoneE164}
      cancelled={sp.cancelled === "1"}
    />
  );
}
