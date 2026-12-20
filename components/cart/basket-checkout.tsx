"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { basket, useBasket, useBasketReady } from "./cart-store";
import { QuantityStepper } from "../quantity-stepper";
import { ProductVisual } from "../product-visual";
import { LockIcon, PhoneIcon, TruckIcon } from "../icons";
import { buildQuote, findZone, normalisePostcode, type ZoneRule } from "@/lib/delivery";
import { formatPence } from "@/lib/money";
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

const FIELDS = {
  customerName: { label: "Full name", autoComplete: "name", type: "text" },
  phone: { label: "Phone number", autoComplete: "tel", type: "tel", inputMode: "tel" },
  email: { label: "Email", autoComplete: "email", type: "email", inputMode: "email" },
  addressLine1: { label: "Address", autoComplete: "address-line1", type: "text" },
  addressLine2: { label: "Address line 2 (optional)", autoComplete: "address-line2", type: "text" },
  town: { label: "Town", autoComplete: "address-level2", type: "text" },
  postcode: { label: "Postcode", autoComplete: "postal-code", type: "text" },
} as const;
type FieldName = keyof typeof FIELDS;

export function BasketCheckout(props: Props) {
  const router = useRouter();
  const items = useBasket();
  const ready = useBasketReady();
  const formRef = useRef<HTMLFormElement>(null);

  const [fulfilment, setFulfilment] = useState<Fulfilment>("DELIVERY");
  const [values, setValues] = useState<Record<FieldName | "notes" | "website", string>>({
    customerName: "",
    phone: "",
    email: "",
    addressLine1: "",
    addressLine2: "",
    town: "",
    postcode: "",
    notes: "",
    website: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const productById = useMemo(() => new Map(props.products.map((p) => [p.id, p])), [props.products]);

  // Drop anything in the stored basket that's no longer on sale.
  const unavailable = Object.keys(items).filter((id) => !productById.has(id));
  useEffect(() => {
    unavailable.forEach((id) => basket.remove(id));
  }, [unavailable.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps

  const lines = Object.entries(items)
    .filter(([id]) => productById.has(id))
    .map(([productId, quantity]) => ({ productId, quantity }));

  // Delivery preview — the server recalculates this authoritatively.
  const postcode = normalisePostcode(values.postcode);
  const zone = fulfilment === "DELIVERY" && postcode ? findZone(postcode, props.zones) : null;
  const deliveryCharge = fulfilment === "COLLECTION" ? 0 : zone ? zone.chargePence : null;
  const quote = buildQuote(lines, props.products, deliveryCharge);
  const noDeliveryHere = fulfilment === "DELIVERY" && postcode && !zone;

  // Payment options.
  const cardPossible = props.stripeAvailable && !(fulfilment === "DELIVERY" && zone && zone.chargePence === null);
  const payOptions: Pay[] = [
    ...(props.stripeAvailable ? (["CARD"] as const) : []),
    ...(props.payLaterEnabled ? (["PAY_LATER"] as const) : []),
  ];
  const [payChoice, setPayChoice] = useState<Pay>(props.stripeAvailable ? "CARD" : "PAY_LATER");
  const pay: Pay = payChoice === "CARD" && !cardPossible && props.payLaterEnabled ? "PAY_LATER" : payChoice;

  function set(name: string, v: string) {
    setValues((s) => ({ ...s, [name]: v }));
    if (errors[name]) setErrors((e) => ({ ...e, [name]: "" }));
    if (formError) setFormError(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setErrors({});
    if (lines.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Only IDs + quantities + details. The server sets every price.
        body: JSON.stringify({ ...values, items: lines, fulfilment, paymentMethod: pay }),
      });
      const data = (await res.json().catch(() => ({}))) as { redirectUrl?: string; error?: string; fields?: Record<string, string> };
      if (!res.ok || !data.redirectUrl) {
        setFormError(data.error ?? "Something went wrong. Please try again.");
        if (data.fields) {
          setErrors(data.fields);
          const first = Object.keys(data.fields)[0];
          formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
        }
        setSubmitting(false);
        return;
      }
      if (data.redirectUrl.startsWith("/")) {
        basket.clear();
        router.push(data.redirectUrl);
      } else {
        window.location.assign(data.redirectUrl); // Stripe Checkout
      }
    } catch {
      setFormError("We couldn't reach the server. Check your connection and try again, or give us a call.");
      setSubmitting(false);
    }
  }

  if (!ready) {
    return <div className="container-site min-h-[50vh] py-16" aria-busy="true" />;
  }

  if (lines.length === 0) {
    return (
      <div className="container-site py-16 text-center md:py-24">
        <h1 className="text-4xl font-bold">Your basket is empty</h1>
        <p className="text-ink-soft mt-3 text-lg">Add some firewood, kindling or road salt to get started.</p>
        <Link href="/shop" className="btn btn-primary mt-8 px-10">
          Shop firewood
        </Link>
      </div>
    );
  }

  const field = (name: FieldName, extra?: { half?: boolean; onBlur?: () => void }) => {
    const f = FIELDS[name];
    const err = errors[name];
    const required = !name.endsWith("2");
    return (
      <div className={extra?.half ? "" : "sm:col-span-2"}>
        <label htmlFor={`f-${name}`} className="field-label">
          {f.label}
        </label>
        <input
          id={`f-${name}`}
          name={name}
          type={f.type}
          inputMode={"inputMode" in f ? f.inputMode : undefined}
          autoComplete={f.autoComplete}
          required={required}
          value={values[name]}
          onChange={(e) => set(name, e.target.value)}
          onBlur={extra?.onBlur}
          aria-invalid={err ? true : undefined}
          aria-describedby={err ? `e-${name}` : undefined}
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

  const submitLabel = submitting ? "Placing order…" : pay === "CARD" ? `Pay ${formatPence(quote.totalPence)} securely` : "Place order";
  const hasSoldOut = quote.lines.some((l) => productById.get(l.productId)?.soldOut);
  const canSubmit = !submitting && !noDeliveryHere && payOptions.length > 0 && !hasSoldOut;

  return (
    <div className="container-site py-8 md:py-12">
      <h1 className="text-4xl font-bold md:text-5xl">Basket &amp; checkout</h1>
      {props.cancelled && (
        <p role="status" className="bg-amber/15 mt-4 rounded-lg p-4 font-semibold">
          Payment was cancelled — nothing has been charged. Your basket is still here.
        </p>
      )}

      <form ref={formRef} onSubmit={submit} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <div className="space-y-8">
          {/* 1. Items */}
          <section aria-labelledby="h-items" className="bg-cream-50 shadow-card ring-ink/5 rounded-xl p-5 ring-1 md:p-6">
            <h2 id="h-items" className="label text-xl font-semibold">
              1. Your items
            </h2>
            {errors.items && <p className="field-error">{errors.items}</p>}
            <ul className="divide-ink/10 mt-4 divide-y">
              {quote.lines.map((l) => {
                const p = productById.get(l.productId)!;
                return (
                  <li key={l.productId} className="flex flex-wrap items-center gap-4 py-4">
                    <div className="bg-wood-800 relative h-16 w-16 shrink-0 overflow-hidden rounded-lg">
                      <ProductVisual image={p.image} visual={p.visual} name={p.name} sizes="64px" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{p.name}</p>
                      {p.soldOut && <p className="text-ember-700 text-sm font-bold">SOLD OUT — please remove this item to continue.</p>}
                      <p className="text-ink-soft text-sm">
                        {formatPence(l.unitPricePence)} {p.unitLabel}
                      </p>
                    </div>
                    <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
                      <QuantityStepper size="sm" value={l.quantity} onChange={(q) => basket.set(l.productId, q)} label={p.name} />
                      <p className="label w-20 text-right text-xl font-semibold">{formatPence(l.lineTotalPence)}</p>
                      <button
                        type="button"
                        onClick={() => basket.remove(l.productId)}
                        className="text-ember-700 text-sm font-semibold underline underline-offset-2"
                        aria-label={`Remove ${p.name}`}
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Link href="/shop" className="text-ember-700 mt-2 inline-block text-sm font-semibold underline underline-offset-2">
              + Add more items
            </Link>
          </section>

          {/* 2. Delivery */}
          <section aria-labelledby="h-delivery" className="bg-cream-50 shadow-card ring-ink/5 rounded-xl p-5 ring-1 md:p-6">
            <h2 id="h-delivery" className="label text-xl font-semibold">
              2. {props.collectionEnabled ? "Delivery or collection" : "Delivery details"}
            </h2>

            {props.collectionEnabled && (
              <fieldset className="mt-4 grid gap-3 sm:grid-cols-2">
                <legend className="sr-only">Delivery or collection</legend>
                {(["DELIVERY", "COLLECTION"] as const).map((opt) => (
                  <label
                    key={opt}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 p-4 ${fulfilment === opt ? "border-ember-700 bg-white" : "border-cream-300"}`}
                  >
                    <input
                      type="radio"
                      name="fulfilment"
                      value={opt}
                      checked={fulfilment === opt}
                      onChange={() => setFulfilment(opt)}
                      className="accent-ember-700 h-5 w-5"
                    />
                    <span className="font-semibold">{opt === "DELIVERY" ? "Deliver to me" : "I'll collect"}</span>
                  </label>
                ))}
              </fieldset>
            )}
            {fulfilment === "COLLECTION" && props.collectionInstructions && (
              <p className="bg-cream-200/60 mt-4 rounded-lg p-4 whitespace-pre-line">{props.collectionInstructions}</p>
            )}

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {field("customerName")}
              {field("phone", { half: true })}
              {field("email", { half: true })}
              {fulfilment === "DELIVERY" && (
                <>
                  {field("addressLine1")}
                  {field("addressLine2")}
                  {field("town", { half: true })}
                  {field("postcode", { half: true })}
                </>
              )}
              <div className="sm:col-span-2">
                <label htmlFor="f-notes" className="field-label">
                  Anything we should know? (optional)
                </label>
                <textarea
                  id="f-notes"
                  name="notes"
                  rows={3}
                  maxLength={500}
                  value={values.notes}
                  onChange={(e) => set("notes", e.target.value)}
                  placeholder="e.g. where to leave the bags, best time to call"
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

            {fulfilment === "DELIVERY" && (
              <div className="bg-cream-200/60 mt-5 flex items-start gap-3 rounded-lg p-4" aria-live="polite">
                <TruckIcon className="text-ember-700 mt-0.5 h-6 w-6 shrink-0" />
                <p>
                  {!postcode ? (
                    "Enter your postcode to see your delivery option."
                  ) : noDeliveryHere ? (
                    <strong className="text-ember-700">
                      Sorry, we don&apos;t currently deliver to {postcode} online — please give us a call.
                    </strong>
                  ) : zone!.chargePence === 0 ? (
                    <>
                      <strong>{zone!.name}: free delivery.</strong> We&apos;ll be in touch to arrange a time.
                    </>
                  ) : zone!.chargePence === null ? (
                    <>
                      <strong>{zone!.name}:</strong> a small delivery charge applies. We&apos;ll confirm it with you when we call, before
                      anything is delivered.
                    </>
                  ) : (
                    <>
                      <strong>
                        {zone!.name}: {formatPence(zone!.chargePence)} delivery.
                      </strong>
                    </>
                  )}
                </p>
              </div>
            )}
          </section>

          {/* 3. Payment */}
          <section aria-labelledby="h-pay" className="bg-cream-50 shadow-card ring-ink/5 rounded-xl p-5 ring-1 md:p-6">
            <h2 id="h-pay" className="label text-xl font-semibold">
              3. Payment
            </h2>
            {errors.paymentMethod && <p className="field-error">{errors.paymentMethod}</p>}
            {payOptions.length === 0 ? (
              <p className="mt-3">
                Online ordering is paused. Please call{" "}
                <a className="text-ember-700 font-semibold underline" href={`tel:${props.phoneE164}`}>
                  {props.phoneDisplay}
                </a>
                .
              </p>
            ) : (
              <fieldset className="mt-4 space-y-3">
                <legend className="sr-only">How would you like to pay?</legend>
                {props.stripeAvailable && (
                  <label
                    className={`flex items-start gap-3 rounded-lg border-2 p-4 ${!cardPossible ? "cursor-not-allowed opacity-60" : "cursor-pointer"} ${pay === "CARD" ? "border-ember-700 bg-white" : "border-cream-300"}`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="CARD"
                      disabled={!cardPossible}
                      checked={pay === "CARD"}
                      onChange={() => setPayChoice("CARD")}
                      className="accent-ember-700 mt-1 h-5 w-5"
                    />
                    <span>
                      <span className="flex items-center gap-2 font-semibold">
                        <LockIcon className="h-4 w-4" /> Pay by card now
                      </span>
                      <span className="text-ink-soft block text-sm">
                        {cardPossible
                          ? "Secure payment through Stripe. We never see or store your card details."
                          : "Not available until the delivery charge for your area is confirmed."}
                      </span>
                    </span>
                  </label>
                )}
                {props.payLaterEnabled && (
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-lg border-2 p-4 ${pay === "PAY_LATER" ? "border-ember-700 bg-white" : "border-cream-300"}`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="PAY_LATER"
                      checked={pay === "PAY_LATER"}
                      onChange={() => setPayChoice("PAY_LATER")}
                      className="accent-ember-700 mt-1 h-5 w-5"
                    />
                    <span>
                      <span className="font-semibold">Order now, pay later</span>
                      <span className="text-ink-soft block text-sm">
                        No payment is taken online. Timber &amp; Flame will contact you to confirm your order and arrange payment.
                      </span>
                    </span>
                  </label>
                )}
              </fieldset>
            )}
          </section>
        </div>

        {/* Summary */}
        <aside aria-labelledby="h-summary" className="bg-char-900 text-cream-100 shadow-card rounded-xl p-5 md:p-6 lg:sticky lg:top-28">
          <h2 id="h-summary" className="label text-xl font-semibold">
            Order summary
          </h2>
          <dl className="text-cream-200 mt-4 space-y-2">
            {quote.lines.map((l) => (
              <div key={l.productId} className="flex justify-between gap-4">
                <dt>
                  {l.quantity} × {l.name}
                </dt>
                <dd>{formatPence(l.lineTotalPence)}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-4 border-t border-white/10 pt-2">
              <dt>Subtotal</dt>
              <dd>{formatPence(quote.subtotalPence)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt>{fulfilment === "COLLECTION" ? "Collection" : "Delivery"}</dt>
              <dd className="text-right">
                {fulfilment === "COLLECTION"
                  ? "Free"
                  : !postcode
                    ? "Enter postcode"
                    : noDeliveryHere
                      ? "—"
                      : zone!.chargePence === 0
                        ? "FREE"
                        : zone!.chargePence === null
                          ? "To be confirmed"
                          : formatPence(zone!.chargePence)}
              </dd>
            </div>
            <div className="text-cream-50 flex items-baseline justify-between gap-4 border-t border-white/10 pt-3">
              <dt className="label text-lg">Total</dt>
              <dd className="label text-3xl font-semibold">
                {formatPence(quote.totalPence)}
                {fulfilment === "DELIVERY" && zone?.chargePence === null && (
                  <span className="text-cream-200 block text-right text-sm font-normal">+ delivery</span>
                )}
              </dd>
            </div>
          </dl>

          {formError && (
            <p role="alert" className="bg-ember-700 mt-4 rounded-lg p-3 font-semibold text-white">
              {formError}
            </p>
          )}

          <button type="submit" disabled={!canSubmit} className="btn btn-primary mt-5 w-full text-lg" aria-busy={submitting}>
            {submitLabel}
          </button>
          <p className="text-cream-200/70 mt-3 text-center text-sm">
            {pay === "CARD" ? "You'll be taken to Stripe's secure payment page." : "You'll get an order number straight away."}
          </p>
          <a
            href={`tel:${props.phoneE164}`}
            className="text-cream-200 mt-4 flex items-center justify-center gap-2 text-sm underline-offset-4 hover:underline"
          >
            <PhoneIcon className="h-4 w-4" /> Rather order by phone? {props.phoneDisplay}
          </a>
        </aside>
      </form>
    </div>
  );
}
