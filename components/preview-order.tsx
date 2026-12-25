"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { OrderConfirmation } from "./order-confirmation";
import { PREVIEW_ORDER_KEY, type OrderView } from "@/lib/order-view";

const subscribe = () => () => {};
const read = () => {
  try {
    return sessionStorage.getItem(PREVIEW_ORDER_KEY) ?? "";
  } catch {
    return "";
  }
};

export function PreviewOrder({ settings }: { settings: React.ComponentProps<typeof OrderConfirmation>["settings"] }) {
  const stored = useSyncExternalStore(subscribe, read, () => null);
  if (stored === null) return <div className="min-h-[60vh]" aria-busy="true" />;
  if (!stored) {
    return (
      <div className="container-site max-w-3xl py-14">
        <h1 className="text-4xl">No sample order yet</h1>
        <p className="mt-4 text-xl">
          Place one from{" "}
          <Link href="/shop" className="link">
            the shop
          </Link>{" "}
          to see what customers get.
        </p>
      </div>
    );
  }
  return (
    <>
      <p className="container-site mt-8 max-w-3xl">
        <strong>Sample order.</strong> This is the page a customer sees. Nothing was saved, and no emails were sent.
      </p>
      <OrderConfirmation order={JSON.parse(stored) as OrderView} settings={settings} />
    </>
  );
}
