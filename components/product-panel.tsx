"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { AddControl } from "./add-control";
import { ProductVisual } from "./product-visual";
import { describe, type ProductGroup } from "@/lib/products";
import { formatPenceShort } from "@/lib/money";

/** One shop entry. Softwood and hardwood versions share an entry, with a choice between them. */
export function ProductPanel({ group, wide = false, preload = false }: { group: ProductGroup; wide?: boolean; preload?: boolean }) {
  const { variants } = group;
  const [selectedId, setSelectedId] = useState((variants.find((v) => !v.soldOut) ?? variants[0]).id);
  const selected = variants.find((v) => v.id === selectedId) ?? variants[0];
  const detail = describe(selected);
  const name = useId();

  return (
    <article id={variants[0].id} className={`sheet flex flex-col overflow-hidden ${wide ? "md:flex-row" : ""}`}>
      <div className={`relative shrink-0 overflow-hidden ${wide ? "aspect-[3/2] md:aspect-auto md:min-h-80 md:w-[42%]" : "aspect-[3/2]"}`}>
        <ProductVisual
          image={selected.image}
          visual={selected.visual}
          name={selected.name}
          preload={preload}
          sizes={wide ? "(min-width: 768px) 500px, 100vw" : "(min-width: 640px) 380px, 100vw"}
        />
      </div>
      <div className={`flex flex-1 flex-col p-5 ${wide ? "md:p-8" : ""}`}>
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <h3 className="min-w-0 flex-1 text-2xl">
            <Link href={`/shop/${selected.id}`} className="underline-offset-4 hover:underline">
              {group.title}
            </Link>
          </h3>
          <p className="shrink-0 text-right">
            <span className="price block text-4xl">{formatPenceShort(selected.pricePence)}</span>
            <span className="text-ink-soft text-base">{selected.unitLabel}</span>
          </p>
        </div>
        <p className="mt-2 mb-5 max-w-prose flex-1">{selected.shortDescription}</p>

        {variants.length > 1 && (
          <fieldset className="mb-5">
            <legend className="mb-2 font-bold">Type of wood</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {variants.map((v) => (
                <label
                  key={v.id}
                  className={`has-focus-visible:outline-ink flex cursor-pointer items-center gap-3 rounded-md border-2 px-3 py-2.5 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 ${v.id === selected.id ? "border-ink bg-pine-100" : "border-line"}`}
                >
                  <input
                    type="radio"
                    name={name}
                    checked={v.id === selected.id}
                    onChange={() => setSelectedId(v.id)}
                    className="accent-net-600 h-5 w-5 shrink-0"
                  />
                  <span className="leading-tight">
                    <strong>{describe(v).wood ?? v.name}</strong>
                    <span className="block text-base">{v.soldOut ? "Sold out for now" : formatPenceShort(v.pricePence)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {variants.length === 1 && detail.wood && <p className="mb-5 font-bold">{detail.wood} only</p>}
        {group.seasoning === "part" && (
          <p className="bg-pine-100 mb-5 rounded-md px-3 py-2">
            <strong>Not ready to use yet.</strong> Stack them under cover to finish drying before you burn them.
          </p>
        )}
        <AddControl key={selected.id} product={selected} />
      </div>
    </article>
  );
}
