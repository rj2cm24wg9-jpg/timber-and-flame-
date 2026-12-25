import { normalisePostcode } from "./delivery";

export type CheckoutFields = {
  customerName: string;
  phone: string;
  email: string;
  addressLine1: string;
  addressLine2: string;
  town: string;
  postcode: string;
};

/** Fields in the order they appear, so focus goes to the first one that needs fixing. */
export const FIELD_ORDER = [
  "items",
  "customerName",
  "phone",
  "email",
  "addressLine1",
  "addressLine2",
  "town",
  "postcode",
  "notes",
] as const;

/**
 * Quick checks in the browser so mistakes show instantly. The server runs its
 * own full validation (lib/validation.ts); this only has to agree with it.
 */
export function checkFields(v: CheckoutFields, delivery: boolean): Record<string, string> {
  const errors: Record<string, string> = {};
  if (v.customerName.trim().length < 2) errors.customerName = "Enter your name";
  if (v.phone.replace(/\D/g, "").length < 10) errors.phone = "Enter a UK phone number, like 07700 900123";
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) errors.email = "Enter an email address, like name@example.com";
  if (delivery) {
    if (v.addressLine1.trim().length < 3) errors.addressLine1 = "Enter your house and street";
    if (v.town.trim().length < 2) errors.town = "Enter your town or village";
    if (!normalisePostcode(v.postcode)) errors.postcode = "Enter a full UK postcode, like PH7 3AB";
  }
  return errors;
}
