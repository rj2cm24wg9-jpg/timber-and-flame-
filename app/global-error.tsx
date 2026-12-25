"use client";

import { DEFAULT_SETTINGS } from "@/config/business";

/** Last resort if the whole layout fails, so it can't rely on the site's own styles. */
export default function GlobalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en-GB">
      <body style={{ font: "18px/1.55 system-ui, sans-serif", color: "#2b1813", margin: 0, padding: "4rem 1.5rem" }}>
        <title>Timber & Flame Firewood</title>
        <h1>The website isn&apos;t loading</h1>
        <p>
          Try again in a moment, or call <a href={`tel:${DEFAULT_SETTINGS.phoneE164}`}>{DEFAULT_SETTINGS.phoneDisplay}</a> to order.
        </p>
        <button type="button" onClick={() => retry()} style={{ font: "inherit", fontWeight: 700, padding: "0.75rem 1.25rem" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
