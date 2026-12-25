// Run with node --conditions=react-server --import tsx --test scripts/order-email.test.mjs
// No checkout, database, external API or SMTP access.
import test, { beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { sendOwnerNotification, sendCustomerConfirmation } from "../lib/email.ts";
import { isSoldOut } from "../config/catalog.ts";

const order = {
  id: "example", orderNumber: "TF-EXAMPLE", createdAt: new Date("2026-07-31T23:30:00Z"),
  customerName: "Sam <Jones>", email: "buyer@example.invalid", phone: "01234",
  addressLine1: "1 Main Street", addressLine2: "Flat 3", town: "Town", postcode: "AA1 1AA",
  deliveryZoneName: "Local", deliveryChargePence: 500, fulfilment: "DELIVERY",
  notes: "By gate\n<script>alert(1)</script>", paymentMethod: "PAY_LATER",
  paymentStatus: "UNPAID", status: "PENDING", subtotalPence: 2400, totalPence: 2900,
  accessToken: "private-link", items: [
    { id: "1", productName: "Logs & kindling", quantity: 2, unitPricePence: 1200, lineTotalPence: 2400 },
  ],
};
const original = process.env;
let calls;
beforeEach(t => {
  process.env = {
    RESEND_API_KEY: "mock-only", RESEND_FROM_EMAIL: "sender@example.invalid",
    ORDER_EMAIL_FROM: "Legacy <legacy@example.invalid>", ORDER_NOTIFICATION_EMAIL: "shop@example.invalid",
  };
  calls = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls.push({ url, key: init.headers["Idempotency-Key"], ...JSON.parse(init.body) });
    return Response.json({ id: "mock" });
  });
});
afterEach(() => { process.env = original; });

test("owner uses verified sender, reply-to and UK date with complete escaped totals", async () => {
  assert.ok(await sendOwnerNotification(order));
  const m = calls[0];
  assert.equal(m.url, "https://api.resend.com/emails");
  assert.equal(m.key, "order-example-owner");
  assert.equal(m.from, "Timber & Flame <sender@example.invalid>");
  assert.deepEqual(m.to, ["shop@example.invalid"]);
  assert.equal(m.reply_to, order.email);
  for (const part of [m.html, m.text]) {
    for (const expected of ["TF-EXAMPLE","1 August 2026","00:30","Pay later","Delivery",
      "01234",order.email,"1 Main Street, Flat 3, Town, AA1 1AA","2 ×","£12.00","£24.00","£5.00","£29.00","By gate"]) {
      assert.ok(part.includes(expected), expected);
    }
    assert.doesNotMatch(part, /private-link|mock-only/);
  }
  assert.match(m.html, /<table/);
  assert.match(m.html, /Logs &amp; kindling/);
  assert.match(m.html, /Sam &lt;Jones&gt;/);
  assert.doesNotMatch(m.html, /<script>|<pre>/);
});

test("legacy named sender and corrected inbox fallback, no onboarding fallback", async () => {
  delete process.env.RESEND_FROM_EMAIL;
  delete process.env.ORDER_NOTIFICATION_EMAIL;
  assert.ok(await sendOwnerNotification(order));
  assert.equal(calls[0].from, "Legacy <legacy@example.invalid>");
  assert.deepEqual(calls[0].to, ["timberflame84@gmail.com"]);
  delete process.env.ORDER_EMAIL_FROM;
  assert.equal(await sendOwnerNotification(order), false);
  assert.equal(calls.length, 1);
});

test("wrong-variant owner address in env is overridden to timberflame84", async () => {
  for (const dead of ["timberandflame84@gmail.com", "timberandflame86@gmail.com"]) {
    process.env.ORDER_NOTIFICATION_EMAIL = dead;
    assert.ok(await sendOwnerNotification(order));
    assert.deepEqual(calls.at(-1).to, ["timberflame84@gmail.com"]);
  }
});

test("unconfirmed, cancelled, refunded or sessionless cards cannot notify", async () => {
  const card = { ...order, paymentMethod: "CARD", stripeSessionId: "fixture", paymentStatus: "PAID", status: "PAID" };
  for (const patch of [{ paymentStatus: "AWAITING_PAYMENT" }, { paymentStatus: "FAILED" },
    { paymentStatus: "REFUNDED" }, { status: "CANCELLED" }, { stripeSessionId: null }]) {
    assert.equal(await sendOwnerNotification({ ...card, ...patch }), false);
  }
  assert.equal(calls.length, 0);
  assert.ok(await sendCustomerConfirmation(card, "01234"));
  assert.equal(calls[0].key, "order-example-customer");
  assert.deepEqual(calls[0].to, [order.email]);
  assert.match(calls[0].text, /received your card payment/);
  assert.doesNotMatch(calls[0].html, /admin\/orders/);
});

test("free, collection and unpriced delivery stay distinct", async () => {
  for (const [patch, expected] of [[{ deliveryChargePence: 0 }, "Included"],
    [{ fulfilment: "COLLECTION" }, "Collection"], [{ deliveryChargePence: null }, "delivery to be confirmed"]]) {
    await sendOwnerNotification({ ...order, ...patch, totalPence: 2400 });
    for (const part of [calls.at(-1).text, calls.at(-1).html]) assert.ok(part.includes(expected));
  }
});

test("ambiguous failure retries identical Resend body and key, permanent refusal stops", async () => {
  fetch.mock.mockImplementationOnce(async () => { throw new Error("timeout"); });
  assert.ok(await sendOwnerNotification(order));
  const [a,b] = fetch.mock.calls.map(c => c.arguments[1]);
  assert.equal(a.headers["Idempotency-Key"], "order-example-owner");
  assert.equal(a.headers["Idempotency-Key"], b.headers["Idempotency-Key"]);
  assert.equal(a.body, b.body);
  fetch.mock.mockImplementationOnce(async () => new Response(null, { status: 422 }));
  assert.equal(await sendOwnerNotification(order), false);
  assert.equal(fetch.mock.callCount(), 3);
});

test("hardwood remains sold out across both bulk IDs and pickup", () => {
  for (const id of ["fully-seasoned-pickup-hardwood","fully-seasoned-bulk-hardwood","fully-seasoned-bulk-bag"])
    assert.ok(isSoldOut(id));
});

test("paid webhook retry recovers the owner message without resending the customer confirmation", async t => {
  const { db, schema } = await import("../lib/db.ts");
  const { notifyOrderPlaced } = await import("../lib/orders.ts");
  const row = { ...order, paymentMethod: "CARD", stripeSessionId: "fixture", paymentStatus: "PAID", status: "PAID" };
  t.mock.method(db, "transaction", async run => run({
    select: () => ({ from: table => ({ where: () => {
      if (table === schema.orders) return { for: mode => {
        assert.equal(mode, "update");
        return [row];
      } };
      if (table === schema.orderItems) return order.items;
      if (table === schema.siteSettings) return [{ phoneDisplay: "01234" }];
      throw Error("unexpected table");
    } }) }),
    update: () => ({ set: patch => ({ where: () => Object.assign(row, patch) }) }),
  }));
  fetch.mock.mockImplementationOnce(async () => new Response(null, { status: 403 }));
  assert.equal(await notifyOrderPlaced(row.id, true), false);
  assert.equal(row.ownerNotifiedAt, undefined);
  assert.ok(await notifyOrderPlaced(row.id, false));
  assert.ok(row.ownerNotifiedAt instanceof Date);
  assert.ok(await notifyOrderPlaced(row.id, false));
  assert.deepEqual(fetch.mock.calls.map(call => call.arguments[1].headers["Idempotency-Key"]),
    ["order-example-owner","order-example-customer","order-example-owner"]);
});

test("customer mail switches to Gmail only when nothing can already have been sent", async t => {
  const nodemailer = (await import("nodemailer")).default;
  const gmail = [];
  t.mock.method(nodemailer, "createTransport", () => ({ sendMail: async m => { gmail.push(m); return { accepted: [m.to] }; } }));
  Object.assign(process.env, { GMAIL_USER: "shop@example.invalid", GMAIL_APP_PASSWORD: "mock" });
  const timeout = async () => { throw new Error("timeout"); };
  const status = code => async () => new Response(null, { status: code });
  for (const [first, second, sent] of [[status(403), null, 1], [timeout, status(409), 0], [timeout, status(403), 0],
    [status(500), status(403), 0], [status(409), status(409), 0]]) {
    gmail.length = 0;
    const replies = [first, second];
    fetch.mock.mockImplementation(async () => replies.shift()());
    assert.equal(await sendCustomerConfirmation(order, "01234"), sent === 1);
    assert.equal(gmail.length, sent);
  }
});

test("a preview never sends mail", async () => {
  process.env.VERCEL_ENV = "preview";
  assert.equal(await sendOwnerNotification(order), false);
  assert.equal(await sendCustomerConfirmation(order, "01234"), false);
  assert.equal(calls.length, 0);
});
