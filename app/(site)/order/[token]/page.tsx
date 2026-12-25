import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getOrderWithItems } from "@/lib/orders";
import { getSettings } from "@/lib/catalog";
import { ClearBasket } from "@/components/cart/clear-basket";
import { OrderConfirmation } from "@/components/order-confirmation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
  referrer: "no-referrer", // the URL contains the order's private token
};

export default async function OrderPage(props: PageProps<"/order/[token]">) {
  const { token } = await props.params;
  const sp = await props.searchParams;
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) notFound();

  const [order, settings] = await Promise.all([getOrderWithItems({ accessToken: token }), getSettings()]);
  if (!order) notFound();

  const card = order.paymentMethod === "CARD";
  const paid = order.paymentStatus === "PAID";
  const failed = card && (order.paymentStatus === "FAILED" || order.paymentStatus === "EXPIRED");

  return (
    <>
      {/* Card orders empty the basket here, once the payment has actually been made. */}
      {card && (paid || sp.from === "stripe") && !failed && <ClearBasket />}
      {/* Stripe's webhook normally lands within seconds; refresh until it does. */}
      {card && order.paymentStatus === "AWAITING_PAYMENT" && <meta httpEquiv="refresh" content="4" />}
      <OrderConfirmation order={order} settings={settings} />
    </>
  );
}
