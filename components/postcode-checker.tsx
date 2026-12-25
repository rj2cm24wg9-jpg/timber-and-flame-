"use client";

import Link from "next/link";
import { useState } from "react";
import { findZone, normalisePostcode, type ZoneRule } from "@/lib/delivery";
import { formatPence } from "@/lib/money";
import { savePostcode } from "@/lib/saved-postcode";

type Result = { kind: "invalid" } | { kind: "none"; postcode: string } | { kind: "zone"; postcode: string; zone: ZoneRule };

/** Tells someone what delivery costs before they start an order. */
export function PostcodeChecker({ zones, phoneDisplay, phoneE164 }: { zones: ZoneRule[]; phoneDisplay: string; phoneE164: string }) {
  const [value, setValue] = useState("");
  const [result, setResult] = useState<Result | null>(null);

  function check(e: React.FormEvent) {
    e.preventDefault();
    const postcode = normalisePostcode(value);
    if (!postcode) return setResult({ kind: "invalid" });
    savePostcode(postcode);
    const zone = findZone(postcode, zones);
    setResult(zone ? { kind: "zone", postcode, zone } : { kind: "none", postcode });
  }

  const phone = (
    <a href={`tel:${phoneE164}`} className="link whitespace-nowrap">
      {phoneDisplay}
    </a>
  );

  return (
    <div className="sheet self-start p-5 md:p-7">
      <form onSubmit={check} noValidate>
        <label htmlFor="check-postcode" className="field-label text-xl">
          What does delivery cost to my postcode?
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          <input
            id="check-postcode"
            name="postcode"
            autoComplete="postal-code"
            maxLength={10}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setResult(null);
            }}
            aria-invalid={result?.kind === "invalid" || undefined}
            aria-describedby="check-result"
            placeholder="PH7 3AB"
            className="field placeholder:text-paint-500 w-auto min-w-0 flex-1 basis-40 uppercase"
          />
          <button type="submit" className="btn btn-primary">
            Check postcode
          </button>
        </div>
      </form>
      <div id="check-result" role="status" className="min-h-6 *:mt-3">
        {result?.kind === "invalid" && <p className="field-error">Enter a full UK postcode, like PH7 3AB.</p>}
        {result?.kind === "none" && (
          <p>
            We don&apos;t deliver to {result.postcode} through the website. Call {phone} and we&apos;ll see what we can do.
          </p>
        )}
        {result?.kind === "zone" && (
          <p>
            <strong>
              {result.zone.chargePence === 0
                ? `Yes. Delivery to ${result.postcode} is included in the price.`
                : result.zone.chargePence === null
                  ? `${result.postcode} is outside our Crieff delivery area.`
                  : `Yes. Delivery to ${result.postcode} costs ${formatPence(result.zone.chargePence)}.`}
            </strong>{" "}
            {result.zone.chargePence === null ? (
              <>
                You can still order. We&apos;ll confirm the delivery cost with you before anything is delivered, or call {phone} to ask
                first.
              </>
            ) : (
              <Link href="/shop" className="link">
                Choose your firewood
              </Link>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
