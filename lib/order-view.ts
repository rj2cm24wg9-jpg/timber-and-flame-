import type { Order, OrderItem } from "@/db/schema";

/** The parts of an order shown on the customer's confirmation page. */
export type OrderView = Pick<
  Order,
  | "orderNumber"
  | "customerName"
  | "phone"
  | "addressLine1"
  | "addressLine2"
  | "town"
  | "postcode"
  | "fulfilment"
  | "deliveryZoneName"
  | "deliveryChargePence"
  | "subtotalPence"
  | "totalPence"
  | "paymentMethod"
  | "paymentStatus"
> & { items: Pick<OrderItem, "productName" | "quantity" | "lineTotalPence">[] };

const PREVIEW_ORDER_KEY = "tf-preview-order";
let held = "";

/** A preview deployment keeps its sample order in this browser tab only. */
export function savePreviewOrder(order: unknown) {
  held = JSON.stringify(order);
  try {
    sessionStorage.setItem(PREVIEW_ORDER_KEY, held);
  } catch {
    /* storage blocked: it lasts until the page is reloaded */
  }
}

export function readPreviewOrder(): string {
  if (held) return held;
  try {
    return sessionStorage.getItem(PREVIEW_ORDER_KEY) ?? "";
  } catch {
    return "";
  }
}
