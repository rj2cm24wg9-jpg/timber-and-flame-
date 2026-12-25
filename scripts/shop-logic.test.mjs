import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { checkFields } from "../lib/checkout-form.ts";
import { explicitSslMode } from "../lib/db-url.ts";
import { buildQuote, findZone, normalisePostcode } from "../lib/delivery.ts";
import { describe as describeProduct, groupProducts } from "../lib/products.ts";
import { siteUrl } from "../lib/site.ts";
import { isStripeConfigured } from "../lib/stripe.ts";
import { checkoutSchema } from "../lib/validation.ts";
import { DEFAULT_PRODUCTS } from "../config/catalog.ts";

const ENV = { ...process.env };
afterEach(() => {
  process.env = { ...ENV };
});

const zones = [
  { id: "far", name: "Outside", description: null, postcodePrefixes: [], chargePence: null, enabled: true, sortOrder: 99 },
  { id: "crieff", name: "Crieff", description: null, postcodePrefixes: ["PH7"], chargePence: 0, enabled: true, sortOrder: 1 },
];

test("postcodes are tidied, and nonsense is refused", () => {
  assert.equal(normalisePostcode(" ph73ab "), "PH7 3AB");
  assert.equal(normalisePostcode("PH7"), null);
});

test("PH7 is Crieff, but PH70-style and other districts are not", () => {
  assert.equal(findZone("PH7 3AB", zones).id, "crieff");
  assert.equal(findZone("PH6 2AA", zones).id, "far");
  assert.equal(findZone("PH2 7AB", zones).id, "far");
  assert.equal(findZone("PH6 2AA", [zones[1]]), null);
});

test("totals come from the price list, and an unknown delivery charge adds nothing", () => {
  const prices = [{ id: "a", name: "A", pricePence: 700 }];
  const lines = [
    { productId: "a", quantity: 3 },
    { productId: "gone", quantity: 9 },
  ];
  assert.equal(buildQuote(lines, prices, 500).totalPence, 2600);
  const unknown = buildQuote(lines, prices, null);
  assert.equal(unknown.totalPence, 2100);
  assert.equal(unknown.deliveryChargePence, null);
});

test("product names are read for grouping, and other names are left alone", () => {
  assert.deepEqual(describeProduct({ name: "Fully Seasoned Pickup Load — Softwood", unitLabel: "per load" }), {
    title: "Pickup load",
    detail: "Fully seasoned softwood",
    seasoning: "full",
    wood: "Softwood",
  });
  const salt = describeProduct({ name: "Road Salt", unitLabel: "per bag" });
  assert.equal(salt.title, "Road Salt");
  assert.equal(salt.seasoning, null);
});

test("every product appears in exactly one shop group", () => {
  const groups = groupProducts(DEFAULT_PRODUCTS);
  const ids = groups.flatMap((g) => g.variants.map((v) => v.id));
  assert.deepEqual([...ids].sort(), DEFAULT_PRODUCTS.map((p) => p.id).sort());
  assert.equal(groups.find((g) => g.key === "full:Pickup load").variants.length, 2);
});

const good = {
  customerName: "Sam Test",
  phone: "07700 900123",
  email: "sam@example.test",
  addressLine1: "1 High Street",
  addressLine2: "",
  town: "Crieff",
  postcode: "ph7 3ab",
};
const order = (v) => ({ ...v, items: [{ productId: "a", quantity: 1 }], fulfilment: "DELIVERY", paymentMethod: "PAY_LATER" });

test("details the form accepts are accepted by the server too", () => {
  assert.deepEqual(checkFields(good, true), {});
  assert.equal(checkoutSchema.safeParse(order(good)).success, true);
  const spaced = { ...good, email: " sam@example.test " };
  assert.deepEqual(checkFields(spaced, true), {});
  assert.equal(checkoutSchema.parse(order(spaced)).email, "sam@example.test");
});

test("missing details are flagged, and an address isn't needed for collection", () => {
  const empty = Object.fromEntries(Object.keys(good).map((k) => [k, ""]));
  assert.deepEqual(Object.keys(checkFields(empty, true)), ["customerName", "phone", "email", "addressLine1", "town", "postcode"]);
  assert.deepEqual(Object.keys(checkFields(empty, false)), ["customerName", "phone", "email"]);
});

test("database connections state full certificate checking outright", () => {
  assert.equal(explicitSslMode("postgres://h/db?sslmode=require"), "postgres://h/db?sslmode=verify-full");
  assert.equal(explicitSslMode("postgres://h/db?a=1&sslmode=require&b=2"), "postgres://h/db?a=1&sslmode=verify-full&b=2");
  assert.equal(explicitSslMode("postgres://localhost/db"), "postgres://localhost/db");
  assert.equal(explicitSslMode(undefined), undefined);
});

test("a preview links to itself and never takes card payments", () => {
  process.env.NEXT_PUBLIC_SITE_URL = "https://live.example.test/";
  process.env.STRIPE_SECRET_KEY = "placeholder";
  process.env.STRIPE_WEBHOOK_SECRET = "placeholder";
  process.env.VERCEL_ENV = "production";
  assert.equal(siteUrl(), "https://live.example.test");
  assert.equal(isStripeConfigured(), true);
  process.env.VERCEL_ENV = "preview";
  process.env.VERCEL_BRANCH_URL = "branch.example.test";
  assert.equal(siteUrl(), "https://branch.example.test");
  assert.equal(isStripeConfigured(), false);
});
