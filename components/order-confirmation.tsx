import Link from "next/link";
import { PhoneIcon } from "./icons";
import { formatPence } from "@/lib/money";
import type { OrderView } from "@/lib/order-view";
import type { PublicSettings } from "@/lib/catalog";

type Contact = Pick<PublicSettings, "phoneDisplay" | "phoneE164" | "collectionInstructions">;

/** What the customer sees after ordering. Also used, with a sample order, on preview deployments. */
export function OrderConfirmation({ order, settings }: { order: OrderView; settings: Contact }) {
  const card = order.paymentMethod === "CARD";
  const paid = order.paymentStatus === "PAID";
  const refunded = order.paymentStatus === "REFUNDED";
  const awaiting = card && order.paymentStatus === "AWAITING_PAYMENT";
  const failed = card && (order.paymentStatus === "FAILED" || order.paymentStatus === "EXPIRED");
  const delivery = order.fulfilment === "DELIVERY";
  const chargeUnknown = delivery && order.deliveryChargePence === null;
  const firstName = order.customerName.split(" ")[0];
  const phone = (
    <a href={`tel:${settings.phoneE164}`} className="link whitespace-nowrap">
      {settings.phoneDisplay}
    </a>
  );

  return (
    <div className="container-site max-w-3xl py-10 [overflow-wrap:anywhere] md:py-14">
      {failed ? (
        <>
          <h1 className="text-4xl md:text-5xl">Your payment didn&apos;t go through</h1>
          <p className="mt-4 text-xl">
            Your card wasn&apos;t charged for order {order.orderNumber}.{" "}
            <Link href="/basket" className="link">
              Go back to your basket
            </Link>{" "}
            to try again, or call {phone}.
          </p>
        </>
      ) : awaiting ? (
        <>
          <h1 className="text-4xl md:text-5xl">Confirming your payment</h1>
          <p className="mt-4 text-xl" role="status">
            This usually takes a few seconds. The page updates by itself.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-4xl md:text-5xl">Thanks, {firstName}. We&apos;ve got your order</h1>
          <p className="mt-4 text-xl">
            {refunded ? "This order has been refunded." : paid ? "Your payment has been received." : "You haven't paid anything yet."}
          </p>
        </>
      )}

      {!failed && !refunded && (
        <section aria-labelledby="h-next" className="bg-pine-100 mt-8 rounded-md p-5 md:p-7">
          <h2 id="h-next" className="text-2xl">
            What happens next
          </h2>
          <p className="mt-2 text-xl">
            We&apos;ll contact you on <strong>{order.phone}</strong> to {delivery ? "arrange your delivery" : "confirm your collection"}
            {chargeUnknown ? ", agree the delivery cost" : ""}
            {paid || awaiting ? "" : " and sort out payment"}.
          </p>
          <p className="mt-3">
            Need to change something? Call {phone} and give your order number, <strong>{order.orderNumber}</strong>. You can also{" "}
            <Link href="/ordering" className="link">
              cancel your order
            </Link>
            .
          </p>
        </section>
      )}

      <section aria-labelledby="h-order" className="sheet mt-8 p-5 md:p-7">
        <h2 id="h-order" className="text-2xl">
          Order {order.orderNumber}
        </h2>
        <table className="mt-4 w-full text-left">
          <caption className="sr-only">What you ordered</caption>
          <thead className="sr-only">
            <tr>
              <th scope="col">Item</th>
              <th scope="col">Price</th>
            </tr>
          </thead>
          <tbody className="divide-line border-line divide-y border-y">
            {order.items.map((i, n) => (
              <tr key={n}>
                <td className="py-3 pr-4">
                  {i.quantity} × {i.productName}
                </td>
                <td className="py-3 text-right font-bold">{formatPence(i.lineTotalPence)}</td>
              </tr>
            ))}
            <tr>
              <th scope="row" className="py-3 pr-4 font-normal">
                {delivery ? `Delivery${order.deliveryZoneName ? ` (${order.deliveryZoneName})` : ""}` : "Collection"}
              </th>
              <td className="py-3 text-right font-bold">
                {!delivery || order.deliveryChargePence === 0
                  ? "Included"
                  : order.deliveryChargePence === null
                    ? "We'll confirm"
                    : formatPence(order.deliveryChargePence)}
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="font-display pt-4 text-xl">
                Total
              </th>
              <td className="pt-4 text-right">
                <span className="price text-3xl">{formatPence(order.totalPence)}</span>
                {chargeUnknown && <span className="block">plus delivery</span>}
              </td>
            </tr>
          </tfoot>
        </table>

        <div className="border-line mt-6 grid gap-6 border-t pt-6 *:min-w-0 sm:grid-cols-2">
          <div>
            <h3 className="text-xl">{delivery ? "Delivering to" : "Collection"}</h3>
            {delivery ? (
              <address className="mt-1 not-italic">
                {[order.customerName, order.addressLine1, order.addressLine2, order.town, order.postcode].filter(Boolean).map((line, n) => (
                  <span key={n} className="block break-words">
                    {line}
                  </span>
                ))}
              </address>
            ) : (
              <p className="mt-1 whitespace-pre-line">{settings.collectionInstructions ?? "We'll confirm the details with you."}</p>
            )}
          </div>
          <div>
            <h3 className="text-xl">Payment</h3>
            <p className="mt-1">
              {refunded
                ? "Refunded"
                : paid
                  ? card
                    ? "Paid by card"
                    : "Paid"
                  : failed
                    ? "Card payment not completed"
                    : card
                      ? "Card payment being confirmed"
                      : "Pay later. We'll agree how when we contact you."}
            </p>
          </div>
        </div>
      </section>

      <div className="no-print mt-8 flex flex-wrap gap-3">
        <a href={`tel:${settings.phoneE164}`} className="btn btn-outline">
          <PhoneIcon className="h-5 w-5" /> Call us
        </a>
        <Link href="/" className="btn btn-outline">
          Back to the home page
        </Link>
      </div>
    </div>
  );
}
