import { z } from "zod";
import { ORDER_LIMITS } from "@/config/catalog";
import { normalisePostcode } from "./delivery";

const trimmed = (max: number) => z.string().trim().max(max);

/** UK phone: 10–11 digits once spaces etc are removed, optional +44. */
const phone = z
  .string()
  .trim()
  .max(20)
  .refine((v) => /^(\+44\s?|0)[\d\s()-]{9,14}$/.test(v) && v.replace(/\D/g, "").length >= 10, {
    message: "Please enter a valid UK phone number",
  });

export const checkoutSchema = z
  .object({
    items: z
      .array(
        z.object({
          productId: z.string().min(1).max(64),
          quantity: z.number().int().min(1).max(ORDER_LIMITS.maxQuantityPerLine),
        }),
      )
      .min(1, "Your basket is empty")
      .max(ORDER_LIMITS.maxLines),
    fulfilment: z.enum(["DELIVERY", "COLLECTION"]),
    paymentMethod: z.enum(["CARD", "PAY_LATER"]),
    customerName: trimmed(80).min(2, "Please enter your name"),
    phone,
    email: trimmed(120).pipe(z.email("Please enter a valid email address")),
    addressLine1: trimmed(120).optional().default(""),
    addressLine2: trimmed(120).optional().default(""),
    town: trimmed(60).optional().default(""),
    postcode: trimmed(10).optional().default(""),
    notes: trimmed(500).optional().default(""),
    /** Same for every retry of one order, so a lost reply can't lead to two orders. */
    attemptId: z.uuid().optional(),
    /** Honeypot — real people never fill this in. */
    website: z.string().max(0).optional().default(""),
  })
  .superRefine((v, ctx) => {
    if (v.fulfilment === "DELIVERY") {
      if (v.addressLine1.length < 3) ctx.addIssue({ code: "custom", path: ["addressLine1"], message: "Please enter your address" });
      if (v.town.length < 2) ctx.addIssue({ code: "custom", path: ["town"], message: "Please enter your town" });
      if (!normalisePostcode(v.postcode)) ctx.addIssue({ code: "custom", path: ["postcode"], message: "Please enter a valid UK postcode" });
    }
    const ids = v.items.map((i) => i.productId);
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: "custom", path: ["items"], message: "Duplicate items" });
  });

export type CheckoutInput = z.infer<typeof checkoutSchema>;

/** Flatten zod issues into { field: message } for the form. */
export function fieldErrors(err: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
