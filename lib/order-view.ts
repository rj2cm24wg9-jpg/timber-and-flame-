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

/** Where a preview deployment keeps its sample order: this browser tab only. */
export const PREVIEW_ORDER_KEY = "tf-preview-order";
