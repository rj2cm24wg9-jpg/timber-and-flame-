/**
 * Checkout state that outlives the basket page, so a customer can go back to
 * the shop without retyping everything. Held in memory only: it's never
 * stored, and it goes when the tab is closed or reloaded.
 */
export type Typed = {
  customerName: string;
  phone: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  town: string;
  postcode: string;
  notes: string;
  website: string;
};

let typed: Typed | null = null;
let attempt: { order: string; id: string } | null = null;

export const draft = {
  get: () => typed,
  set(values: Typed) {
    typed = values;
  },
  clear() {
    typed = null;
    attempt = null;
  },
  /** Repeating the same order repeats its ID, so the server can tell a retry from a second order. */
  attemptId(order: string): string | undefined {
    if (attempt?.order !== order) {
      attempt = typeof crypto.randomUUID === "function" ? { order, id: crypto.randomUUID() } : null;
    }
    return attempt?.id;
  },
};
