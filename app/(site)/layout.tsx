import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { MobileActionBar } from "@/components/mobile-action-bar";
import { JsonLd } from "@/components/json-ld";
import { getActiveProducts, getSettings } from "@/lib/catalog";
import { isPreview } from "@/lib/preview";
import { localBusinessJsonLd } from "@/lib/seo";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const [settings, products] = await Promise.all([getSettings(), getActiveProducts()]);
  const prices = Object.fromEntries(products.map((p) => [p.id, p.pricePence]));

  return (
    <>
      <a href="#main" className="btn btn-light sr-only z-50 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      {isPreview() && (
        <p className="bg-pine-300 px-4 py-2 text-center text-base">
          <strong>Preview of the new website.</strong> Try anything you like: orders placed here aren&apos;t real.
        </p>
      )}
      {settings.announcement && <p className="bg-ink px-4 py-2 text-center text-base font-bold text-white">{settings.announcement}</p>}
      <Header phoneDisplay={settings.phoneDisplay} phoneE164={settings.phoneE164} onSale={products.map((p) => p.id)} />
      <main id="main" tabIndex={-1} className="flex-1 outline-none focus-visible:shadow-none">
        {children}
      </main>
      <Footer settings={settings} />
      <MobileActionBar phoneE164={settings.phoneE164} prices={prices} />
      <JsonLd data={localBusinessJsonLd(settings, products)} />
    </>
  );
}
