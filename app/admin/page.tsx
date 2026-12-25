import Link from "next/link";
import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { formatPence } from "@/lib/money";
import { PAYMENT_LABELS, STATUS_LABELS } from "@/lib/orders";
import { isStripeConfigured } from "@/lib/stripe";
import type { OrderStatus } from "@/db/schema";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orders" };

const STATUS_STYLE: Record<OrderStatus, string> = {
  PENDING: "bg-pine-100 text-ink",
  PAID: "bg-twine-100 text-twine",
  PREPARING: "bg-salt/15 text-ink",
  OUT_FOR_DELIVERY: "bg-salt/25 text-ink",
  COMPLETED: "bg-ink/10 text-ink-soft",
  CANCELLED: "bg-net-100 text-net-700",
};

export default async function OrdersPage(props: PageProps<"/admin">) {
  await requireAdmin();
  const sp = await props.searchParams;
  const filter = typeof sp.status === "string" && sp.status in STATUS_LABELS ? (sp.status as OrderStatus) : null;
  const o = schema.orders;

  const [rows, counts, [stats]] = await Promise.all([
    db.query.orders.findMany({
      where: filter ? eq(o.status, filter) : undefined,
      orderBy: desc(o.createdAt),
      limit: 200,
      with: { items: true },
    }),
    db.select({ status: o.status, n: count() }).from(o).groupBy(o.status),
    db
      .select({
        n: count(),
        total: sql<number>`coalesce(sum(${o.totalPence}), 0)::int`,
      })
      .from(o)
      .where(and(gte(o.createdAt, sql`now() - interval '30 days'`), sql`${o.status} <> 'CANCELLED'`)),
  ]);
  const countBy = Object.fromEntries(counts.map((c) => [c.status, c.n])) as Record<string, number>;
  const open = (countBy.PENDING ?? 0) + (countBy.PAID ?? 0) + (countBy.PREPARING ?? 0) + (countBy.OUT_FOR_DELIVERY ?? 0);

  return (
    <div>
      {!isStripeConfigured() && (
        <p className="bg-pine-100 mb-6 rounded-lg p-4 text-base">
          <strong>Card payments are off</strong> — customers can only “order now, pay later”. Add your Stripe keys to switch on card
          payments (see README).
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Open orders" value={String(open)} />
        <Stat label="Orders (30 days)" value={String(stats?.n ?? 0)} />
        <Stat label="Order value (30 days)" value={formatPence(stats?.total ?? 0)} />
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2">
        <h1 className="mr-4 text-3xl font-bold">Orders</h1>
        <FilterLink href="/admin" active={!filter} label="All" />
        {(Object.keys(STATUS_LABELS) as OrderStatus[]).map((s) => (
          <FilterLink key={s} href={`/admin?status=${s}`} active={filter === s} label={`${STATUS_LABELS[s]} (${countBy[s] ?? 0})`} />
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="mt-8 rounded-lg bg-white p-6">No orders yet.</p>
      ) : (
        <div className="sheet mt-6 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-base">
            <thead className="bg-paint-900 text-base font-bold text-white">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Placed</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-line divide-y">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-page">
                  <td className="px-4 py-3">
                    <Link href={`/admin/orders/${r.id}`} className="text-net-700 font-bold underline underline-offset-2">
                      {r.orderNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{fmtDate(r.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="font-bold">{r.customerName}</div>
                    <div className="text-ink-soft">
                      {r.fulfilment === "DELIVERY" ? `${r.town ?? ""} ${r.postcode ?? ""}` : "Collection"}
                    </div>
                  </td>
                  <td className="px-4 py-3">{r.items.map((i) => `${i.quantity}× ${i.productName}`).join(", ")}</td>
                  <td className="px-4 py-3 text-right font-bold whitespace-nowrap">
                    {formatPence(r.totalPence)}
                    {r.fulfilment === "DELIVERY" && r.deliveryChargePence === null && (
                      <div className="text-net-700 text-base font-normal">+ delivery TBC</div>
                    )}
                  </td>
                  <td className="px-4 py-3">{PAYMENT_LABELS[r.paymentStatus]}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-base font-bold whitespace-nowrap ${STATUS_STYLE[r.status]}`}>
                      {STATUS_LABELS[r.status]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="sheet p-5">
      <p className="text-ink-soft text-base font-bold">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
    </div>
  );
}

function FilterLink({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`rounded-full px-3 py-1.5 text-base font-bold ${active ? "bg-ink text-white" : "border-line hover:bg-page border bg-white"}`}
    >
      {label}
    </Link>
  );
}
