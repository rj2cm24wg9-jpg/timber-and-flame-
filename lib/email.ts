import "server-only";
import type { OrderWithItems } from "@/db/schema";
import { formatPence } from "./money";
import { BRAND } from "@/config/business";
import { siteUrl } from "./site";

type FullOrder = OrderWithItems;

/** HTML version of the plain-text body so mail clients always render details. */
function toHtml(text: string): string {
  const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#111"><pre style="font-family:Arial,sans-serif;white-space:pre-wrap;margin:0">${esc}</pre></div>`;
}

/**
 * Sends email via Resend's HTTP API first (RESEND_API_KEY in Vercel;
 * ORDER_EMAIL_FROM optional — defaults to Resend's onboarding@resend.dev
 * test sender, which can only deliver to the Resend account owner's email
 * until a custom domain is verified in Resend). Falls back to Gmail SMTP
 * (GMAIL_USER + GMAIL_APP_PASSWORD) if Resend is not configured or rejects
 * the send (e.g. customer confirmations before a domain is verified).
 * If neither is configured, emails are skipped and logged — orders are
 * still saved and visible in /admin.
 */
async function sendViaResend(to: string, subject: string, text: string, replyTo?: string): Promise<boolean | null> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return null; // not configured — try Gmail
  const from = process.env.ORDER_EMAIL_FROM?.trim() || `${BRAND.name} <onboarding@resend.dev>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [to], subject, text, html: toHtml(text), ...(replyTo ? { reply_to: replyTo } : {}) }),
    });
    if (!res.ok) {
      console.error("[email] Resend send failed", res.status, await res.text().catch(() => ""));
      return false;
    }
    const body = (await res.json().catch(() => null)) as { id?: string } | null;
    console.log(`[email] sent "${subject}" to ${to} via Resend (${body?.id ?? "no id"})`);
    return true;
  } catch (e) {
    console.error("[email] Resend send failed", e instanceof Error ? e.message : e);
    return false;
  }
}
async function sendViaGmail(to: string, subject: string, text: string, replyTo?: string): Promise<boolean | null> {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  if (!user || !pass) return null; // not configured — try Resend
  try {
    const nodemailer = (await import("nodemailer")).default;
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass },
    });
    const info = await transporter.sendMail({
      from: process.env.ORDER_EMAIL_FROM?.trim() || `${BRAND.name} <${user}>`,
      to,
      subject,
      text,
      html: toHtml(text),
      ...(replyTo ? { replyTo } : {}),
    });
    console.log(`[email] sent "${subject}" to ${to} via Gmail (${info.messageId})`);
    return true;
  } catch (e) {
    console.error("[email] Gmail send failed", e instanceof Error ? e.message : e);
    return false;
  }
}

async function send(to: string, subject: string, text: string, replyTo?: string): Promise<boolean> {
  const resend = await sendViaResend(to, subject, text, replyTo);
  if (resend === true) return true;
  const gmail = await sendViaGmail(to, subject, text, replyTo);
  if (gmail !== null) return gmail;
  console.warn(`[email] not configured — skipped "${subject}" to ${to}`);
  return false;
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
  const to = process.env.ORDER_NOTIFICATION_EMAIL?.trim() || "timberandflame84@gmail.com";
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
