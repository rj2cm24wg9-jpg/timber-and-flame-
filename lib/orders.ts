import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "./db";
import { buildQuote, findZone, normalisePostcode } from "./delivery";
import { isPreview } from "./preview";
import type { OrderView } from "./order-view";
import type { CheckoutInput } from "./validation";
import type { OrderWithItems } from "@/db/schema";
import { canNotify, sendCustomerConfirmation, sendOwnerNotification } from "./email";
import { isSoldOut } from "@/config/catalog";

export class CheckoutError extends Error {
  constructor(
    message: string,
    public field?: string,
  ) {
    super(message);
  }
}

// No 0/O/1/I/L — easy to read out over the phone.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
function newOrderNumber(): string {
  return "TF-" + Array.from(randomBytes(6), (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export async function getOrderWithItems(where: { id: string } | { accessToken: string }): Promise<OrderWithItems | null> {
  const cond = "id" in where ? eq(schema.orders.id, where.id) : eq(schema.orders.accessToken, where.accessToken);
  const order = await db.query.orders.findFirst({ where: cond, with: { items: true } });
  return order ?? null;
}

/**
 * Checks and prices an order from validated input, without saving anything.
 * Prices, products and the delivery charge are all read fresh from the
 * database here — the browser only tells us WHICH products and HOW MANY.
 * Nothing it sends about money is used.
 */
async function priceOrder(input: CheckoutInput, opts: { stripeAvailable: boolean }) {
  const ids = input.items.map((i) => i.productId);
  if (ids.some(isSoldOut)) {
    throw new CheckoutError("One of the items in your basket is sold out. Please remove it and review your basket.", "items");
  }
  const [[settings], products, zones] = await Promise.all([
    db.select().from(schema.siteSettings).where(eq(schema.siteSettings.id, 1)),
    db
      .select()
      .from(schema.products)
      .where(and(inArray(schema.products.id, ids), eq(schema.products.active, true))),
    db.select().from(schema.deliveryZones),
  ]);
  if (!settings) throw new Error("Site settings missing — run `npm run db:seed`");

  if (products.length !== input.items.length) {
    throw new CheckoutError("One of the items in your basket is no longer available. Please review your basket.", "items");
  }

  // Fulfilment + delivery charge — decided on the server.
  let deliveryZoneId: string | null = null;
  let deliveryZoneName: string | null = null;
  let deliveryChargePence: number | null = 0;
  let postcode: string | null = null;

  if (input.fulfilment === "COLLECTION") {
    if (!settings.collectionEnabled) throw new CheckoutError("Collection isn't available at the moment.", "fulfilment");
  } else {
    postcode = normalisePostcode(input.postcode);
    if (!postcode) throw new CheckoutError("Please enter a valid UK postcode", "postcode");
    const zone = findZone(postcode, zones);
    if (!zone) throw new CheckoutError("Sorry, we don't currently deliver to that postcode — please give us a call.", "postcode");
    deliveryZoneId = zone.id;
    deliveryZoneName = zone.name;
    deliveryChargePence = zone.chargePence;
  }

  // Payment rules.
  if (input.paymentMethod === "CARD") {
    if (!opts.stripeAvailable) throw new CheckoutError("Card payment isn't available yet.", "paymentMethod");
    if (deliveryChargePence === null)
      throw new CheckoutError(
        "We need to confirm the delivery charge for your area first, so card payment isn't available for this order. Please choose ‘Order now, pay later’.",
        "paymentMethod",
      );
  } else if (!settings.payLaterEnabled) {
    throw new CheckoutError("Please pay by card to complete your order.", "paymentMethod");
  }

  const quote = buildQuote(input.items, products, deliveryChargePence);
  if (quote.subtotalPence <= 0) throw new CheckoutError("Your basket is empty", "items");

  const isDelivery = input.fulfilment === "DELIVERY";
  return {
    quote,
    details: {
      customerName: input.customerName,
      phone: input.phone,
      email: input.email.toLowerCase(),
      addressLine1: isDelivery ? input.addressLine1 : null,
      addressLine2: isDelivery ? input.addressLine2 || null : null,
      town: isDelivery ? input.town : null,
      postcode,
      notes: input.notes || null,
      fulfilment: input.fulfilment,
      deliveryZoneId,
      deliveryZoneName,
      deliveryChargePence,
      subtotalPence: quote.subtotalPence,
      totalPence: quote.totalPence,
      paymentMethod: input.paymentMethod,
      paymentStatus: input.paymentMethod === "CARD" ? ("AWAITING_PAYMENT" as const) : ("UNPAID" as const),
    },
  };
}

/** Preview deployments only: the confirmation a customer would see, with nothing saved or sent. */
export async function previewOrder(input: CheckoutInput): Promise<OrderView> {
  const { quote, details } = await priceOrder(input, { stripeAvailable: false });
  return {
    ...details,
    orderNumber: "TF-SAMPLE",
    items: quote.lines.map((l) => ({ productName: l.name, quantity: l.quantity, lineTotalPence: l.lineTotalPence })),
  };
}

export async function createOrder(input: CheckoutInput, opts: { stripeAvailable: boolean }): Promise<OrderWithItems> {
  if (isPreview()) throw new Error("Orders are never saved from a preview deployment");

  // If the reply to a pay-later order gets lost, the customer presses the button again.
  // The browser repeats the same attempt ID, so they get the first order back, not a second.
  const attemptId = input.paymentMethod === "PAY_LATER" ? input.attemptId : undefined;
  const alreadyPlaced = async () => {
    const existing = attemptId ? await getOrderWithItems({ id: attemptId }) : null;
    return existing?.email === input.email.toLowerCase() ? existing : null;
  };
  const earlier = await alreadyPlaced();
  if (earlier) return earlier;

  const { quote, details } = await priceOrder(input, opts);
  const orderId = attemptId ?? randomUUID();

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await db.transaction(async (tx) => {
        await tx.insert(schema.orders).values({
          id: orderId,
          orderNumber: newOrderNumber(),
          accessToken: randomBytes(24).toString("base64url"),
          ...details,
          status: "PENDING",
        });
        await tx.insert(schema.orderItems).values(
          quote.lines.map((l) => ({
            id: randomUUID(),
            orderId,
            productId: l.productId,
            productName: l.name,
            unitPricePence: l.unitPricePence,
            quantity: l.quantity,
            lineTotalPence: l.lineTotalPence,
          })),
        );
      });
      return (await getOrderWithItems({ id: orderId }))!;
    } catch (e) {
      // 23505 = unique violation: the same attempt arriving twice at once, or
      // (astronomically rare) an order-number collision, which is worth a retry.
      if ((e as { cause?: { code?: string } }).cause?.code !== "23505" && (e as { code?: string }).code !== "23505") throw e;
      const twin = await alreadyPlaced();
      if (twin) return twin;
    }
  }
  throw new Error("Could not allocate an order number");
}

// Serialize duplicate callbacks. A failed invocation cannot leave a committed
// "sent" marker. Resend also deduplicates a retry after acceptance but before commit.
export async function notifyOrderPlaced(orderId: string, firstCardPayment = false): Promise<boolean> {
  if (isPreview()) return false;
  try {
    return await db.transaction(async (tx) => {
      const [row] = await tx.select().from(schema.orders).where(eq(schema.orders.id, orderId)).for("update");
      if (!row) return false;
      // A duplicate webhook may acquire this lock before the first payment handler.
      // Only the handler that changed the payment status sends the card confirmation.
      const confirmCard = row.paymentMethod === "CARD" && firstCardPayment;
      if (row.ownerNotifiedAt && !confirmCard) return true;
      const items = await tx.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, orderId));
      const order = { ...row, items };
      if (!canNotify(order)) return true;

      const customer = async () => {
        if (order.paymentMethod === "CARD" && !confirmCard) return;
        const [settings] = await tx.select().from(schema.siteSettings).where(eq(schema.siteSettings.id, 1));
        if (!(await sendCustomerConfirmation(order, settings?.phoneDisplay ?? ""))) {
          console.warn("[email] Customer confirmation failed", order.orderNumber);
        }
      };
      const [owner, confirmation] = await Promise.allSettled([row.ownerNotifiedAt ? true : sendOwnerNotification(order), customer()]);
      if (confirmation.status === "rejected") console.error("[email] Customer confirmation unavailable", order.orderNumber);
      if (owner.status !== "fulfilled" || !owner.value) {
        console.error("[email] Owner notification pending", order.orderNumber);
        return false;
      }
      if (row.ownerNotifiedAt) return true;
      await tx.update(schema.orders).set({ ownerNotifiedAt: new Date() }).where(eq(schema.orders.id, orderId));
      return true;
    });
  } catch {
    // The order already exists. Never return a checkout error that invites a second purchase.
    console.error("[email] Notification transaction failed", orderId);
    return false;
  }
}

export const STATUS_LABELS = {
  PENDING: "Pending",
  PAID: "Paid",
  PREPARING: "Preparing",
  OUT_FOR_DELIVERY: "Out for delivery",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
} as const;

export const PAYMENT_LABELS = {
  UNPAID: "Unpaid (pay later)",
  AWAITING_PAYMENT: "Awaiting card payment",
  PAID: "Paid",
  FAILED: "Payment failed",
  EXPIRED: "Checkout expired",
  REFUNDED: "Refunded",
} as const;
