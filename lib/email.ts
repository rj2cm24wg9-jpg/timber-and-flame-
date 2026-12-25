import "server-only";
import type { OrderWithItems } from "@/db/schema";
import { formatPence } from "./money";
import { BRAND } from "@/config/business";
import { isPreview } from "./preview";
import { siteUrl } from "./site";

type Audience = "owner" | "customer";

/** Correct owner inbox: timber+flame+84, NO "and". Wrong variants bounce (Gmail 550). */
export const OWNER_EMAIL = "timberflame84@gmail.com";
const DEAD_OWNER_EMAILS = ["timberandflame84@gmail.com", "timberandflame86@gmail.com"];

/**
 * Single source of truth for the owner recipient: ORDER_NOTIFICATION_EMAIL,
 * hard-guarded so a stale wrong-variant value in env/DB can never receive order mail.
 */
export function ownerEmail(): string {
  const configured = process.env.ORDER_NOTIFICATION_EMAIL?.trim().toLowerCase();
  if (configured && !DEAD_OWNER_EMAILS.includes(configured)) return configured;
  if (configured) console.warn("[email] ORDER_NOTIFICATION_EMAIL is a wrong variant, using", OWNER_EMAIL);
  return OWNER_EMAIL;
}
const escapeHtml = (s: string) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

export function canNotify(order: OrderWithItems) {
  return (
    order.status !== "CANCELLED" &&
    (order.paymentMethod === "CARD"
      ? order.paymentStatus === "PAID" && !!order.stripeSessionId
      : order.paymentMethod === "PAY_LATER" && order.paymentStatus === "UNPAID")
  );
}

function message(o: OrderWithItems, audience: Audience, phone: string) {
  const owner = audience === "owner";
  const paid = o.paymentStatus === "PAID";
  const collection = o.fulfilment === "COLLECTION";
  const pending = !collection && o.deliveryChargePence === null;
  const total = formatPence(o.totalPence) + (pending ? " + delivery to be confirmed" : "");
  const date = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/London",
  }).format(o.createdAt);
  const address = [o.addressLine1, o.addressLine2, o.town, o.postcode].filter(Boolean).join(", ");
  const delivery = collection
    ? "Collection"
    : [
        o.deliveryZoneName,
        pending ? "Charge to be confirmed" : o.deliveryChargePence === 0 ? "Included" : formatPence(o.deliveryChargePence!),
      ]
        .filter(Boolean)
        .join(" — ");
  const title = owner ? "New order" : "Thank you for your order";
  const subject = owner ? `New order ${o.orderNumber} — ${total}${paid ? " (PAID)" : ""}` : `${title} — ${o.orderNumber}`;
  const link = owner ? `${siteUrl()}/admin/orders/${o.id}` : `${siteUrl()}/order/${o.accessToken}`;
  const action = owner ? "Manage order" : "View your order";
  const next = collection
    ? "We'll confirm when your order is ready to collect."
    : "We'll contact you to arrange delivery" + (pending ? " and confirm the charge." : ".");
  const intro = owner
    ? ""
    : `Hi ${o.customerName.split(" ")[0]}, ${
        paid ? "we've received your card payment." : "no payment has been taken yet. We'll explain how to pay when we contact you."
      } ${next}`;
  const contact = owner ? "" : `${phone ? `Questions? Call ${phone}. ` : ""}Your right to cancel, and how to do it: ${siteUrl()}/ordering`;
  const lines = [...o.items]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((i) => ({
      label: `${i.quantity} × ${i.productName} at ${formatPence(i.unitPricePence)} each`,
      value: formatPence(i.lineTotalPence),
    }));
  const details = [
    ["Fulfilment", collection ? "Collection" : "Delivery"],
    ["Customer", o.customerName],
    ["Email", o.email],
    ["Phone", o.phone],
    ["Delivery address", collection ? "Collection" : address],
    ["Instructions", o.notes || "None supplied"],
  ];
  const payment = paid ? "Paid by card" : "Pay later, not paid yet";
  const text = [
    BRAND.name,
    `${title} ${o.orderNumber}`,
    date + " (UK time)",
    intro,
    payment,
    ...lines.map((i) => `${i.label} = ${i.value}`),
    "Subtotal: " + formatPence(o.subtotalPence),
    "Delivery: " + delivery,
    "Total: " + total,
    ...details.map(([label, value]) => label + ": " + value),
    contact,
    action + ": " + link,
  ]
    .filter(Boolean)
    .join("\n");
  const e = escapeHtml;
  const row = (label: string, value: string) => `<tr>
    <td style="padding:10px 6px 10px 0;border-bottom:1px solid #d3d8da">${e(label)}</td>
    <td align="right" style="padding:10px 0;border-bottom:1px solid #d3d8da">${e(value)}</td></tr>`;
  const html = `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
  <body style="margin:0;background:#f0f2f2;color:#2b1813;font:16px/1.5 Arial,sans-serif">
  <div style="max-width:580px;margin:0 auto;background:#fff;overflow-wrap:anywhere">
    <div style="background:#2a3037;color:#ffffff;border-bottom:5px solid #c8321f;padding:18px 20px;font:bold 22px Georgia,serif">${e(BRAND.name)}</div>
    <div style="padding:20px">
      <h1 style="font:bold 25px Georgia,serif;margin:0">${title} ${e(o.orderNumber)}</h1>
      <p>${e(date)} (UK time)<br><strong style="color:#ab2816">${payment}</strong></p>
      ${intro ? "<p>" + e(intro) + "</p>" : ""}
      <table width="100%" style="border-collapse:collapse;table-layout:fixed;font-size:16px">
        <tr><th align="left" width="65%">Products</th><th align="right">Amount</th></tr>
        ${lines.map((i) => row(i.label, i.value)).join("")}
        ${row("Subtotal", formatPence(o.subtotalPence))}${row("Delivery", delivery)}
      </table>
      <p style="background:#f0f2f2;color:#ab2816;padding:12px;font-size:19px"><strong>Total: ${e(total)}</strong></p>
      ${details.map(([label, value]) => `<p style="word-break:break-word"><strong>${label}</strong><br>${e(value).replaceAll("\n", "<br>")}</p>`).join("")}
      <p>${e(contact)}</p>
      <a href="${e(link)}" style="display:inline-block;background:#ab2816;color:#fff;padding:13px 20px;border-radius:4px;text-decoration:none">${action}</a>
    </div></div></body></html>`;
  return { subject, text, html };
}

async function send(order: OrderWithItems, audience: Audience, phone = ""): Promise<boolean> {
  if (isPreview() || !canNotify(order)) return false;
  const key = process.env.RESEND_API_KEY?.trim();
  const sender = process.env.RESEND_FROM_EMAIL?.trim() || process.env.ORDER_EMAIL_FROM?.trim();
  const to = audience === "owner" ? ownerEmail() : order.email;
  const context = { order: order.orderNumber, audience, to };
  const content = message(order, audience, phone);
  const smtpSend = async (): Promise<boolean> => {
    const user = process.env.GMAIL_USER?.trim();
    const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
    if (!user || !pass) return false;
    try {
      const nodemailer = (await import("nodemailer")).default;
      const smtp = nodemailer.createTransport({
        service: "gmail",
        auth: { user, pass },
        connectionTimeout: 5000,
        socketTimeout: 8000,
      });
      const info = await smtp.sendMail({
        from: `Timber & Flame <${user}>`,
        to,
        ...content,
        ...(audience === "owner" ? { replyTo: order.email } : {}),
      });
      if (info.accepted.length > 0) {
        console.info("[email] Gmail accepted", { ...context, id: info.messageId });
        return true;
      }
      return false;
    } catch {
      console.error("[email] SMTP failed", context);
      return false;
    }
  };
  if (!key) {
    // Only use SMTP before any Resend attempt. A timeout can mean accepted mail.
    if (!process.env.GMAIL_USER?.trim() || !process.env.GMAIL_APP_PASSWORD?.trim()) {
      console.error("[email] No delivery provider configured", context);
      return false;
    }
    return smtpSend();
  }
  if (!sender) {
    console.error("[email] Missing RESEND_FROM_EMAIL", context);
    return smtpSend();
  }
  const from = sender.includes("<") ? sender : `Timber & Flame <${sender}>`;
  const body = JSON.stringify({
    from,
    to: [to],
    ...content,
    ...(audience === "owner" ? { reply_to: order.email } : {}),
  });
  // An ambiguous timeout must never switch providers or generate a new delivery key.
  let ambiguous = false;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(4000),
        headers: { Authorization: "Bearer " + key, "Content-Type": "application/json", "Idempotency-Key": `order-${order.id}-${audience}` },
        body,
      });
      if (response.ok) {
        const result = await response.json();
        if (typeof result?.id === "string" && result.id) {
          console.info("[email] Resend accepted", { ...context, from, id: result.id });
          // Owner mail accepted by Resend was not landing in the owner's Gmail
          // inbox (20 Dec 2026), while Gmail SMTP owner mail historically did.
          // Dual-send the owner copy via Gmail too; duplicates thread together.
          if (audience === "owner") await smtpSend();
          return true;
        }
      }
      console.error("[email] Resend did not confirm acceptance", { ...context, status: response.status });
      // 409 means an earlier attempt with the same key is still being handled, so it isn't a refusal.
      if (!response.ok && response.status < 500 && ![408, 409, 429].includes(response.status)) {
        // Refused outright, so Gmail can't cause a duplicate unless an earlier attempt got through.
        return audience === "owner" || !ambiguous ? smtpSend() : false;
      }
      ambiguous = true;
    } catch {
      ambiguous = true;
      console.error("[email] Resend request failed", context);
    }
    if (!attempt) await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return audience === "owner" ? smtpSend() : false;
}

export const sendOwnerNotification = (order: OrderWithItems) => send(order, "owner");
export const sendCustomerConfirmation = (order: OrderWithItems, phone: string) => send(order, "customer", phone);
