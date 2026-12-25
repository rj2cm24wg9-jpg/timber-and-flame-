"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { basket, useBasket, useBasketReady } from "./cart-store";
import { draft, type Typed } from "./checkout-draft";
import { QuantityStepper } from "../quantity-stepper";
import { ProductVisual } from "../product-visual";
import { checkFields, FIELD_ORDER, type CheckoutFields } from "@/lib/checkout-form";
import { buildQuote, findZone, normalisePostcode, type ZoneRule } from "@/lib/delivery";
import { formatPence, formatPenceShort } from "@/lib/money";
import { savePreviewOrder } from "@/lib/order-view";
import { savedPostcode } from "@/lib/saved-postcode";
import type { PublicProduct } from "@/lib/catalog";

type Props = {
  products: PublicProduct[];
  zones: ZoneRule[];
  stripeAvailable: boolean;
  payLaterEnabled: boolean;
  collectionEnabled: boolean;
  collectionInstructions: string | null;
  phoneDisplay: string;
  phoneE164: string;
  cancelled: boolean;
};

type Fulfilment = "DELIVERY" | "COLLECTION";
type Pay = "CARD" | "PAY_LATER";
type FieldName = keyof CheckoutFields;
type CheckoutResponse = { redirectUrl?: string; preview?: unknown; error?: string; fields?: Record<string, string> };

const FIELDS: Record<FieldName, { label: string; autoComplete: string; type: string; maxLength: number; hint?: string }> = {
  customerName: { label: "Your name", autoComplete: "name", type: "text", maxLength: 80 },
  phone: { label: "Phone number", autoComplete: "tel", type: "tel", maxLength: 20, hint: "So we can arrange delivery" },
  email: { label: "Email", autoComplete: "email", type: "email", maxLength: 120, hint: "For your order confirmation" },
  addressLine1: { label: "House and street", autoComplete: "address-line1", type: "text", maxLength: 120 },
  addressLine2: { label: "Second address line (optional)", autoComplete: "address-line2", type: "text", maxLength: 120 },
  town: { label: "Town or village", autoComplete: "address-level2", type: "text", maxLength: 60 },
  postcode: { label: "Postcode", autoComplete: "postal-code", type: "text", maxLength: 10 },
};

const EMPTY: Typed = {
  customerName: "",
  phone: "",
  email: "",
  addressLine1: "",
  addressLine2: "",
  town: "",
  postcode: "",
  notes: "",
  website: "",
};

export function BasketCheckout(props: Props) {
  // The basket lives in the browser, so wait for it rather than flash "empty".
  if (!useBasketReady()) return <div className="min-h-[60vh]" aria-busy="true" />;
  return <Checkout {...props} />;
}

function Checkout(props: Props) {
  const router = useRouter();
  const items = useBasket();
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const [fulfilment, setFulfilment] = useState<Fulfilment>("DELIVERY");
  const [values, setValues] = useState(() => draft.get() ?? { ...EMPTY, postcode: savedPostcode() });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  // "done" stays true while the confirmation page loads, so the empty basket never flashes up.
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");

  const productById = useMemo(() => new Map(props.products.map((p) => [p.id, p])), [props.products]);

  // Drop anything in the stored basket that's no longer on sale, and say so.
  const [removed, setRemoved] = useState(0);
  const unavailable = Object.keys(items).filter((id) => !productById.has(id));
  if (unavailable.length > removed) setRemoved(unavailable.length);
  const unavailableKey = unavailable.join(",");
  useEffect(() => {
    if (unavailableKey) unavailableKey.split(",").forEach((id) => basket.remove(id));
  }, [unavailableKey]);

  const lines = Object.entries(items)
    .filter(([id]) => productById.has(id))
    .map(([productId, quantity]) => ({ productId, quantity }));

  // Delivery preview — the server recalculates this authoritatively.
  const delivery = fulfilment === "DELIVERY";
  const postcode = normalisePostcode(values.postcode);
  const zone = delivery && postcode ? findZone(postcode, props.zones) : null;
  const quote = buildQuote(lines, props.products, delivery ? (zone?.chargePence ?? null) : 0);
  const noDeliveryHere = delivery && !!postcode && !zone;
  const chargeUnknown = zone?.chargePence === null;

  // Payment options.
  const cardPossible = props.stripeAvailable && !chargeUnknown;
  const canPay = props.stripeAvailable || props.payLaterEnabled;
  const [payChoice, setPayChoice] = useState<Pay>(props.stripeAvailable ? "CARD" : "PAY_LATER");
  const pay: Pay = payChoice === "CARD" && !cardPossible && props.payLaterEnabled ? "PAY_LATER" : payChoice;

  function set(name: string, v: string) {
    const next = { ...values, [name]: v };
    draft.set(next);
    setValues(next);
    if (errors[name]) setErrors((e) => ({ ...e, [name]: "" }));
    if (formError) setFormError(null);
  }

  function showErrors(fields: Record<string, string>, message: string) {
    setErrors(fields);
    setFormError(message);
    const first = FIELD_ORDER.find((f) => fields[f]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state !== "idle" || lines.length === 0) return;
    setFormError(null);
    const problems = checkFields(values, delivery);
    if (Object.keys(problems).length > 0) return showErrors(problems, "Some details are missing or need fixing. They're marked in red.");
    setErrors({});
    setState("sending");
    const order = { ...values, items: lines, fulfilment, paymentMethod: pay };
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Only IDs + quantities + details. The server sets every price.
        body: JSON.stringify({ ...order, attemptId: draft.attemptId(JSON.stringify(order)) }),
      });
      const data = (await res.json().catch(() => ({}))) as CheckoutResponse;
      if (!res.ok || !data.redirectUrl) {
        setState("idle");
        return showErrors(data.fields ?? {}, data.error ?? "Your order didn't go through. Try again, or give us a call.");
      }
      setState("done");
      if (data.redirectUrl.startsWith("/")) {
        if (data.preview) savePreviewOrder(data.preview);
        draft.clear();
        router.push(data.redirectUrl);
        basket.clear();
      } else {
        window.location.assign(data.redirectUrl); // Stripe Checkout
      }
    } catch {
      setState("idle");
      setFormError(
        "We lost the connection before we could confirm your order. It's safe to press the button again: you won't end up with two orders.",
      );
    }
  }

  function removeLine(id: string) {
    basket.remove(id);
    headingRef.current?.focus();
  }

  const phone = (
    <a href={`tel:${props.phoneE164}`} className="link whitespace-nowrap">
      {props.phoneDisplay}
    </a>
  );

  const removedNotice = removed > 0 && (
    <p role="status" className="bg-pine-100 mt-5 rounded-md p-4">
      We took {removed === 1 ? "an item" : `${removed} items`} out of your basket because {removed === 1 ? "it's" : "they're"} no longer
      available.
    </p>
  );

  if (state === "done") {
    return (
      <div className="container-site min-h-[60vh] py-14" role="status">
        <p className="font-display text-3xl font-bold">Placing your order…</p>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="container-site min-h-[55vh] py-14 md:py-20">
        <h1 ref={headingRef} tabIndex={-1} className="text-4xl outline-none focus-visible:shadow-none md:text-5xl">
          Your basket is empty
        </h1>
        {removedNotice}
        <p className="mt-4 text-xl">Pick your logs, kindling or salt from the shop and they&apos;ll appear here.</p>
        <Link href="/shop" className="btn btn-primary mt-7">
          Shop firewood
        </Link>
      </div>
    );
  }

  const field = (name: FieldName, half = false) => {
    const f = FIELDS[name];
    const err = errors[name];
    const describedBy = [f.hint && `h-${name}`, err && `e-${name}`].filter(Boolean).join(" ");
    return (
      <div className={half ? "" : "sm:col-span-2"}>
        <label htmlFor={`f-${name}`} className="field-label">
          {f.label}
        </label>
        {f.hint && (
          <p id={`h-${name}`} className="text-ink-soft -mt-1 mb-1.5 text-base">
            {f.hint}
          </p>
        )}
        <input
          id={`f-${name}`}
          name={name}
          type={f.type}
          autoComplete={f.autoComplete}
          maxLength={f.maxLength}
          required={name !== "addressLine2"}
          value={values[name]}
          onChange={(e) => set(name, e.target.value)}
          aria-invalid={err ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={`field ${name === "postcode" ? "uppercase" : ""}`}
        />
        {err && (
          <p id={`e-${name}`} className="field-error">
            {err}
          </p>
        )}
      </div>
    );
  };

  const radio = (checked: boolean, disabled = false) =>
    `flex items-start gap-3 rounded-md border-2 p-4 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink ${disabled ? "cursor-not-allowed text-ink-soft" : "cursor-pointer"} ${checked ? "border-ink bg-pine-100" : "border-line"}`;

  const sending = state === "sending";
  const hasSoldOut = lines.some((l) => productById.get(l.productId)?.soldOut);
  const blocked = noDeliveryHere || !canPay || hasSoldOut;

  return (
    <div className="container-site py-8 md:py-12">
      <h1 ref={headingRef} tabIndex={-1} className="text-4xl outline-none focus-visible:shadow-none md:text-5xl">
        Your basket
      </h1>
      {props.cancelled && (
        <p role="status" className="bg-pine-100 mt-5 rounded-md p-4 font-bold">
          You cancelled the card payment, so nothing has been charged. Your basket is still here.
        </p>
      )}
      {removedNotice}

      <form ref={formRef} onSubmit={submit} noValidate className="mt-7 grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-start lg:gap-12">
        <div className="space-y-10">
          <section aria-label="Items in your basket">
            {errors.items && <p className="field-error mb-3">{errors.items}</p>}
            <ul className="divide-line border-line divide-y border-y">
              {quote.lines.map((l) => {
                const p = productById.get(l.productId)!;
                return (
                  <li
                    key={l.productId}
                    className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-start gap-x-4 gap-y-3 py-4 sm:grid-cols-[88px_minmax(0,1fr)_auto]"
                  >
                    <div className="relative row-span-2 aspect-square overflow-hidden rounded-md">
                      <ProductVisual image={p.image} visual={p.visual} name="" sizes="88px" />
                    </div>
                    <div className="min-w-0">
                      <Link href={`/shop/${p.id}`} className="leading-snug font-bold underline-offset-4 hover:underline">
                        {p.name}
                      </Link>
                      <p className="text-ink-soft text-base">
                        {formatPenceShort(l.unitPricePence)} {p.unitLabel}
                      </p>
                      {p.soldOut && <p className="field-error">Sold out. Remove it to carry on with your order.</p>}
                    </div>
                    <p className="price text-2xl">{formatPenceShort(l.lineTotalPence)}</p>
                    <div className="col-span-2 flex flex-wrap items-center gap-4">
                      {!p.soldOut && <QuantityStepper value={l.quantity} onChange={(q) => basket.set(l.productId, q)} label={p.name} />}
                      <button type="button" onClick={() => removeLine(l.productId)} className="link py-2" aria-label={`Remove ${p.name}`}>
                        Remove
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Link href="/shop" className="link mt-4 inline-block">
              Add something else
            </Link>
          </section>

          <section aria-labelledby="h-details">
            <h2 id="h-details" className="text-3xl">
              {props.collectionEnabled ? "Delivery or collection" : "Where should we deliver?"}
            </h2>
            {props.collectionEnabled && (
              <fieldset className="mt-5 grid gap-3 sm:grid-cols-2">
                <legend className="sr-only">Delivery or collection</legend>
                {(["DELIVERY", "COLLECTION"] as const).map((opt) => (
                  <label key={opt} className={radio(fulfilment === opt)}>
                    <input
                      type="radio"
                      name="fulfilment"
                      checked={fulfilment === opt}
                      onChange={() => setFulfilment(opt)}
                      className="accent-net-600 mt-1 h-5 w-5"
                    />
                    <span className="font-bold">{opt === "DELIVERY" ? "Deliver it to me" : "I'll collect it"}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {!delivery && props.collectionInstructions && (
              <p className="bg-pine-100 mt-4 rounded-md p-4 whitespace-pre-line">{props.collectionInstructions}</p>
            )}

            <div className="mt-5 grid items-end gap-x-4 gap-y-5 sm:grid-cols-2">
              {field("customerName")}
              {field("phone", true)}
              {field("email", true)}
              {delivery && (
                <>
                  {field("addressLine1")}
                  {field("addressLine2")}
                  {field("town", true)}
                  {field("postcode", true)}
                  <p className="sm:col-span-2" role="status">
                    {!postcode ? (
                      "Your postcode tells us what delivery costs."
                    ) : noDeliveryHere ? (
                      <strong className="text-net-700">We don&apos;t deliver to {postcode} through the website.</strong>
                    ) : zone!.chargePence === 0 ? (
                      <strong className="text-twine">Delivery to {postcode} is included in the price.</strong>
                    ) : chargeUnknown ? (
                      <>
                        <strong>{postcode} is outside our Crieff delivery area.</strong> Place your order and we&apos;ll confirm the
                        delivery cost with you before anything is delivered.
                      </>
                    ) : (
                      <strong>
                        Delivery to {postcode} costs {formatPence(zone!.chargePence!)}.
                      </strong>
                    )}
                    {noDeliveryHere && <> Call {phone} and we&apos;ll see what we can do.</>}
                  </p>
                </>
              )}
              <div className="sm:col-span-2">
                <label htmlFor="f-notes" className="field-label">
                  Anything we should know? (optional)
                </label>
                <p id="h-notes" className="text-ink-soft -mt-1 mb-1.5 text-base">
                  For example, where to put the logs or the best time to call
                </p>
                <textarea
                  id="f-notes"
                  name="notes"
                  rows={3}
                  maxLength={500}
                  value={values.notes}
                  onChange={(e) => set("notes", e.target.value)}
                  aria-describedby="h-notes"
                  className="field"
                />
              </div>
              {/* Honeypot: hidden from people, tempting to bots. */}
              <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
                <label>
                  Website
                  <input
                    tabIndex={-1}
                    autoComplete="off"
                    name="website"
                    value={values.website}
                    onChange={(e) => set("website", e.target.value)}
                  />
                </label>
              </div>
            </div>
          </section>

          <section aria-labelledby="h-pay">
            <h2 id="h-pay" className="text-3xl">
              Payment
            </h2>
            {errors.paymentMethod && <p className="field-error">{errors.paymentMethod}</p>}
            {!canPay ? (
              <p className="mt-3">Online ordering is paused at the moment. Call {phone} to order.</p>
            ) : props.stripeAvailable ? (
              <fieldset className="mt-5 space-y-3">
                <legend className="sr-only">How would you like to pay?</legend>
                <label className={radio(pay === "CARD", !cardPossible)}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    disabled={!cardPossible}
                    checked={pay === "CARD"}
                    onChange={() => setPayChoice("CARD")}
                    className="accent-net-600 mt-1 h-5 w-5 shrink-0"
                  />
                  <span>
                    <strong className="block">Pay by card now</strong>
                    {cardPossible
                      ? "Secure payment through Stripe. We never see your card details."
                      : "Not available until we've confirmed the delivery cost for your area."}
                  </span>
                </label>
                {props.payLaterEnabled && (
                  <label className={radio(pay === "PAY_LATER")}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={pay === "PAY_LATER"}
                      onChange={() => setPayChoice("PAY_LATER")}
                      className="accent-net-600 mt-1 h-5 w-5 shrink-0"
                    />
                    <span>
                      <strong className="block">Order now, pay later</strong>
                      We&apos;ll contact you to confirm your order and agree how you&apos;ll pay.
                    </span>
                  </label>
                )}
              </fieldset>
            ) : (
              <p className="mt-3">
                <strong>You don&apos;t pay anything now.</strong> We&apos;ll contact you to confirm your order and agree how you&apos;ll
                pay.
              </p>
            )}
          </section>
        </div>

        <section aria-labelledby="h-summary" className="sheet p-5 md:p-7 lg:sticky lg:top-28">
          <h2 id="h-summary" className="text-2xl">
            Your order
          </h2>
          <dl className="mt-4 space-y-2">
            {quote.lines.map((l) => (
              <div key={l.productId} className="flex flex-wrap justify-between gap-x-4 min-[19rem]:flex-nowrap">
                <dt className="min-w-0">
                  {l.quantity} × {l.name}
                </dt>
                <dd className="font-bold">{formatPence(l.lineTotalPence)}</dd>
              </div>
            ))}
            <div className="border-line flex justify-between gap-4 border-t pt-3">
              <dt>{delivery ? "Delivery" : "Collection"}</dt>
              <dd className="text-right font-bold">
                {!delivery
                  ? "Included"
                  : !postcode
                    ? "Add your postcode"
                    : noDeliveryHere
                      ? "Not available"
                      : zone!.chargePence === 0
                        ? "Included"
                        : chargeUnknown
                          ? "We'll confirm"
                          : formatPence(zone!.chargePence!)}
              </dd>
            </div>
            <div className="border-line flex flex-wrap items-baseline justify-between gap-x-4 border-t pt-3">
              <dt className="font-display text-xl font-bold">Total</dt>
              <dd className="text-right">
                <span className="price text-3xl sm:text-4xl">{formatPence(quote.totalPence)}</span>
                {chargeUnknown && <span className="block">plus delivery</span>}
              </dd>
            </div>
          </dl>

          {formError && (
            <p role="alert" className="bg-net-100 text-net-800 mt-4 rounded-md p-3 font-bold">
              {formError}
            </p>
          )}

          {pay !== "CARD" && !blocked && (
            <p className="mt-5">
              By placing this order you agree to pay <strong>{formatPence(quote.totalPence)}</strong>
              {chargeUnknown ? " plus the delivery cost we agree with you" : ""}.
            </p>
          )}
          <button
            type="submit"
            disabled={blocked}
            className="btn btn-primary mt-3 w-full text-xl"
            aria-busy={sending}
            aria-disabled={sending}
          >
            {sending ? "Placing your order…" : pay === "CARD" ? `Pay ${formatPence(quote.totalPence)}` : "Place order and pay later"}
          </button>
          {hasSoldOut && <p className="mt-3">Remove the sold-out item to place your order.</p>}
          <p className="mt-4 text-base">
            {pay === "CARD" ? "You'll go to Stripe's secure payment page. " : ""}
            See{" "}
            <Link href="/privacy" className="link">
              how we use your details
            </Link>{" "}
            and{" "}
            <Link href="/ordering" className="link">
              how to cancel
            </Link>{" "}
            if you change your mind.
          </p>
          <p className="border-line mt-4 border-t pt-4">Rather order by phone? Call {phone}.</p>
        </section>
      </form>
    </div>
  );
}
