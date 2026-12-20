"use client";

import { useState } from "react";
import { ProductCard } from "./product-card";
import { formatPenceShort } from "@/lib/money";
import type { PublicProduct } from "@/lib/catalog";

/**
 * Reconstructed grouping (Dec 2026 recovery): fully/part-seasoned pickup
 * loads and bulk bags are separate database products per wood type, shown
 * as one card with a softwood/hardwood selector. Everything else is a
 * single card. Grouping is by product name so admin price edits in
 * /admin/products flow through unchanged.
 */
type Group = { title: string; variants: PublicProduct[] };

function groupProducts(products: PublicProduct[]): Group[] {
  const groups: Group[] = [];
  const byTitle = new Map<string, Group>();
  for (const p of products) {
    const m = p.name.match(/^(Fully Seasoned|Part-Seasoned) (Pickup Load|Bulk Bag)(?:\s+—\s+(.+))?$/);
    const title = m ? `${m[1]} ${m[2]}s` : p.name;
    let g = byTitle.get(title);
    if (!g) {
      g = { title, variants: [] };
      byTitle.set(title, g);
      groups.push(g);
    }
    g.variants.push(p);
  }
  return groups;
}

function variantLabel(p: PublicProduct): string {
  const m = p.name.match(/—\s+(.+)$/);
  return m ? m[1] : p.name;
}

function GroupCard({ group, priority }: { group: Group; priority?: boolean }) {
  const [selectedId, setSelectedId] = useState(group.variants[0]?.id);
  const selected = group.variants.find((v) => v.id === selectedId) ?? group.variants[0];
  if (!selected) return null;
  const isPickup = group.title.includes("Pickup");
  return (
    <div>
      {isPickup && (
        <p className="bg-ember-700 text-cream-50 mb-2 inline-block rounded px-2 py-0.5 text-xs font-bold tracking-wide uppercase">
          Best value
        </p>
      )}
      {group.variants.length > 1 && (
        <div className="mb-2 grid grid-cols-2 gap-2" role="group" aria-label={`${group.title} wood type`}>
          {group.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelectedId(v.id)}
              aria-pressed={v.id === selected.id}
              className={`rounded-lg border px-3 py-2 text-left font-semibold ${
                v.id === selected.id ? "border-ember-700 bg-cream-50 ring-ember-700 ring-1" : "border-ink/15 bg-cream-50/60"
              }`}
            >
              {variantLabel(v)}
              <span className="block text-sm font-normal">{formatPenceShort(v.pricePence)}</span>
              {v.soldOut && (
                <span className="bg-ember-700 text-cream-50 mt-1 inline-block rounded px-2 py-0.5 text-xs font-bold tracking-widest uppercase">
                  Sold out
                </span>
              )}
            </button>
          ))}
        </div>
      )}
      <ProductCard product={{ ...selected, name: group.variants.length > 1 ? group.title : selected.name }} priority={priority} />
    </div>
  );
}

export function ProductGroups({ products }: { products: PublicProduct[] }) {
  const groups = groupProducts(products);
  const sections: { heading: string; blurb: string; groups: Group[] }[] = [
    {
      heading: "Fully Seasoned Firewood",
      blurb: "Ready to burn. Choose softwood or hardwood — the price updates before you add it to your basket.",
      groups: groups.filter((g) => g.title.startsWith("Fully Seasoned")),
    },
    {
      heading: "Part-Seasoned Firewood",
      blurb: "Part-seasoned softwood only. These are not fully seasoned.",
      groups: groups.filter((g) => g.title.startsWith("Part-Seasoned")),
    },
    {
      heading: "Also available",
      blurb: "",
      groups: groups.filter((g) => !g.title.startsWith("Fully Seasoned") && !g.title.startsWith("Part-Seasoned")),
    },
  ].filter((s) => s.groups.length > 0);

  return (
    <div className="space-y-12">
      {sections.map((s) => (
        <section key={s.heading} aria-label={s.heading}>
          <h3 className="text-2xl font-bold md:text-3xl">{s.heading}</h3>
          {s.blurb && <p className="text-ink-soft mt-1">{s.blurb}</p>}
          <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {s.groups.map((g, i) => (
              <div key={g.title} id={g.variants[0]?.id} className="scroll-mt-28">
                <GroupCard group={g} priority={i === 0 && s.heading.startsWith("Fully")} />
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
