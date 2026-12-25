"use client";

import { useState, type Ref } from "react";
import { MinusIcon, PlusIcon } from "./icons";
import { ORDER_LIMITS } from "@/config/catalog";

/** Quantity box with − and +. With `min={0}`, taking it below 1 removes the item. */
export function QuantityStepper({
  value,
  onChange,
  label,
  min = 1,
  plusRef,
  compact = false,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
  min?: number;
  plusRef?: Ref<HTMLButtonElement>;
  /** Narrower on phones, for the price board */
  compact?: boolean;
}) {
  const max = ORDER_LIMITS.maxQuantityPerLine;
  // What's being typed, kept apart from the real quantity so the box can be emptied and retyped.
  const [draft, setDraft] = useState<string | null>(null);
  const button = `grid h-11 place-items-center ${compact ? "w-[36px] sm:w-[44px]" : "w-[44px]"} hover:bg-paint-100 aria-disabled:cursor-not-allowed aria-disabled:opacity-35 aria-disabled:hover:bg-transparent`;

  return (
    <div className="border-ink inline-flex items-center rounded-md border-2 bg-white" role="group" aria-label={`Quantity of ${label}`}>
      <button
        type="button"
        className={button}
        onClick={() => value > min && onChange(value - 1)}
        aria-disabled={value <= min}
        aria-label={`One less ${label}`}
      >
        <MinusIcon className="h-5 w-5" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        maxLength={2}
        value={draft ?? value}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const text = e.target.value.replace(/\D/g, "");
          setDraft(text);
          const n = Number.parseInt(text, 10);
          if (n >= 1) onChange(Math.min(max, n));
        }}
        onKeyDown={(e) => {
          // Enter confirms the number. Without this it would submit the checkout form around it.
          if (e.key !== "Enter") return;
          e.preventDefault();
          setDraft(null);
          e.currentTarget.select();
        }}
        onBlur={() => setDraft(null)}
        className={`h-11 text-center text-xl font-bold ${compact ? "w-8 sm:w-10" : "w-[1.75em]"}`}
        aria-label={`How many: ${label}`}
      />
      <button
        ref={plusRef}
        type="button"
        className={button}
        onClick={() => value < max && onChange(value + 1)}
        aria-disabled={value >= max}
        aria-label={`One more ${label}`}
      >
        <PlusIcon className="h-5 w-5" />
      </button>
    </div>
  );
}
