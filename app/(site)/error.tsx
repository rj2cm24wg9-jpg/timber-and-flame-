"use client";

import { useEffect } from "react";
import { DEFAULT_SETTINGS } from "@/config/business";

export default function SiteError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="container-site min-h-[55vh] py-14 md:py-20">
      <h1 className="text-4xl md:text-5xl">This page didn&apos;t load</h1>
      <p className="mt-4 max-w-xl text-xl">
        Try again in a moment. If you&apos;re placing an order, you can also call{" "}
        <a href={`tel:${DEFAULT_SETTINGS.phoneE164}`} className="link">
          {DEFAULT_SETTINGS.phoneDisplay}
        </a>
        .
      </p>
      <button type="button" onClick={() => retry()} className="btn btn-primary mt-7">
        Try again
      </button>
    </div>
  );
}
