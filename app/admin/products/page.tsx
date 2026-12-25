import { asc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { ActionForm } from "../ui";
import { updateProductAction } from "../actions";
import { isSoldOut } from "@/config/catalog";

export const dynamic = "force-dynamic";
export const metadata = { title: "Products & prices" };

export default async function AdminProductsPage() {
  await requireAdmin();
  const products = await db.select().from(schema.products).orderBy(asc(schema.products.sortOrder));

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-bold">Products &amp; prices</h1>
      <p className="text-ink-soft mt-2">Changes go live on the website straight away. Turn a product off to hide it from the shop.</p>

      <div className="mt-6 space-y-6">
        {products.map((p) => (
          <section key={p.id} className="sheet p-5">
            <ActionForm action={updateProductAction} submitLabel={`Save ${p.name}`}>
              <input type="hidden" name="id" value={p.id} />
              {isSoldOut(p.id) && (
                <p className="bg-net-100 text-net-800 mb-4 rounded-md px-3 py-2 font-bold">
                  Showing as sold out. Your web developer switches this on and off.
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-[1fr_9rem_7rem]">
                <div>
                  <label className="field-label" htmlFor={`n-${p.id}`}>
                    Name
                  </label>
                  <input id={`n-${p.id}`} name="name" defaultValue={p.name} required className="field" />
                </div>
                <div>
                  <label className="field-label" htmlFor={`p-${p.id}`}>
                    Price (£)
                  </label>
                  <input
                    id={`p-${p.id}`}
                    name="price"
                    inputMode="decimal"
                    defaultValue={(p.pricePence / 100).toFixed(2)}
                    required
                    className="field"
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor={`s-${p.id}`}>
                    Order
                  </label>
                  <input id={`s-${p.id}`} name="sortOrder" type="number" min={0} defaultValue={p.sortOrder} className="field" />
                </div>
                <div className="sm:col-span-3">
                  <label className="field-label" htmlFor={`d-${p.id}`}>
                    Short description
                  </label>
                  <textarea
                    id={`d-${p.id}`}
                    name="shortDescription"
                    rows={2}
                    defaultValue={p.shortDescription}
                    required
                    className="field"
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor={`u-${p.id}`}>
                    Unit
                  </label>
                  <input id={`u-${p.id}`} name="unitLabel" defaultValue={p.unitLabel} className="field" />
                </div>
                <div className="sm:col-span-2">
                  <label className="field-label" htmlFor={`i-${p.id}`}>
                    Photo (optional)
                  </label>
                  <input
                    id={`i-${p.id}`}
                    name="image"
                    defaultValue={p.image ?? ""}
                    placeholder="/images/kindling-bag.jpg"
                    className="field"
                  />
                </div>
              </div>
              <label className="mt-4 flex items-center gap-3 font-bold">
                <input type="checkbox" name="active" defaultChecked={p.active} className="accent-net-600 h-5 w-5" />
                Available to order online
              </label>
            </ActionForm>
          </section>
        ))}
      </div>
      <p className="text-ink-soft mt-6 text-base">
        Photos: add the file to <code>/public/images</code> and enter its path, e.g. <code>/images/kindling.jpg</code>. Without a photo, a
        simple illustration is shown.
      </p>
    </div>
  );
}
