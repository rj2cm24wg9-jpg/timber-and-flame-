/**
 * Vercel preview deployments share the live database, so on a preview the
 * site is look-but-don't-touch: prices and settings are read as normal, but
 * no order, payment, email or admin change is ever saved or sent.
 */
export function isPreview(): boolean {
  return process.env.VERCEL_ENV === "preview";
}
