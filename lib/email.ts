import "server-only";
import type { OrderWithItems } from "@/db/schema";
import { formatPence } from "./money";
import { BRAND } from "@/config/business";
import { siteUrl } from "./site";

type FullOrder = OrderWithItems;

/**
 * Sends email through Resend's HTTP API (no SDK needed).
 * If RESEND_API_KEY / ORDER_EMAIL_FROM aren't set, emails are skipped and
 * logged — orders are still saved and visible in /admin.
 */
async function send(to: string, subject: string, text: string, replyTo?: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_EMAIL_FROM;
  if (!key || !from) {
    console.warn(`[email] not configured — skipped "${subject}" to ${to}`);
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  if (!res.ok) {
    console.error("[email] send failed", res.status, await res.text().catch(() => ""));
    return false;
  }
  return true;
}

function describe(order: FullOrder): string {
  const lines = order.items.map(
    (i) => `  ${i.quantity} × ${i.productName} @ ${formatPence(i.unitPricePence)} = ${formatPence(i.lineTotalPence)}`,
  );
  const delivery =
    order.fulfilment === "COLLECTION"
      ? "Collection"
      : order.deliveryChargePence === null
        ? `${order.deliveryZoneName} — charge to be confirmed`
        : order.deliveryChargePence === 0
          ? `${order.deliveryZoneName} — FREE`
          : `${order.deliveryZoneName} — ${formatPence(order.deliveryChargePence)}`;
  const address =
    order.fulfilment === "DELIVERY" ? [order.addressLine1, order.addressLine2, order.town, order.postcode].filter(Boolean).join(", ") : "—";
  return [
    `Order ${order.orderNumber}`,
    ``,
    ...lines,
    ``,
    `Subtotal: ${formatPence(order.subtotalPence)}`,
    `Delivery: ${delivery}`,
    `Total:    ${formatPence(order.totalPence)}${order.deliveryChargePence === null && order.fulfilment === "DELIVERY" ? " + delivery (TBC)" : ""}`,
    `Payment:  ${order.paymentMethod === "CARD" ? "Card (Stripe)" : "Pay later"} — ${order.paymentStatus}`,
    ``,
    `Name:     ${order.customerName}`,
    `Phone:    ${order.phone}`,
    `Email:    ${order.email}`,
    `Address:  ${address}`,
    order.notes ? `Notes:    ${order.notes}` : "",
  ]
    .filter((l) => l !== "")
    .join("\n");
}

export async function sendOwnerNotification(order: FullOrder): Promise<boolean> {
  const to = process.env.ORDER_NOTIFICATION_EMAIL;
  if (!to) {
    console.warn("[email] ORDER_NOTIFICATION_EMAIL not set — owner not emailed for", order.orderNumber);
    return false;
  }
  return send(
    to,
    `New order ${order.orderNumber} — ${formatPence(order.totalPence)}${order.paymentStatus === "PAID" ? " (PAID)" : ""}`,
    `${describe(order)}\n\nManage: ${siteUrl()}/admin/orders/${order.id}`,
    order.email,
  );
}

export async function sendCustomerConfirmation(order: FullOrder, phoneDisplay: string): Promise<boolean> {
  const next =
    order.fulfilment === "COLLECTION"
      ? "We'll be in touch to confirm when your order is ready to collect."
      : "We'll be in touch to arrange delivery" + (order.deliveryChargePence === null ? " and confirm the delivery charge." : ".");
  const pay =
    order.paymentStatus === "PAID"
      ? "Your card payment has been received."
      : "No payment has been taken yet — we'll confirm how to pay when we contact you.";
  return send(
    order.email,
    `Thank you for your order — ${order.orderNumber}`,
    `Hi ${order.customerName.split(" ")[0]},\n\nThanks for ordering from ${BRAND.name}.\n\n${describe(order)}\n\n${pay}\n${next}\n\nQuestions? Call ${phoneDisplay}.\n\nView your order: ${siteUrl()}/order/${order.accessToken}\n\n${BRAND.name}\n${BRAND.town}, ${BRAND.region}`,
  );
}
