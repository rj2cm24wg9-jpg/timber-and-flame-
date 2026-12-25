import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PreviewOrder } from "@/components/preview-order";
import { getSettings } from "@/lib/catalog";
import { isPreview } from "@/lib/preview";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Your order (sample)", robots: { index: false, follow: false } };

/** Preview deployments only: shows the sample order held in this browser tab. */
export default async function PreviewOrderPage() {
  if (!isPreview()) notFound();
  const { phoneDisplay, phoneE164, collectionInstructions } = await getSettings();
  return <PreviewOrder settings={{ phoneDisplay, phoneE164, collectionInstructions }} />;
}
