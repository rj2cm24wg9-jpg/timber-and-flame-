import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddControl } from "@/components/add-control";
import { JsonLd } from "@/components/json-ld";
import { PostcodeChecker } from "@/components/postcode-checker";
import { ProductVisual } from "@/components/product-visual";
import { SEASONING_NOTE, WOOD_NOTE } from "@/config/advice";
import { getActiveProducts, getDeliveryZones, getSettings } from "@/lib/catalog";
import { formatPenceShort } from "@/lib/money";
import { describe, groupProducts } from "@/lib/products";
import { breadcrumbJsonLd, productJsonLd } from "@/lib/seo";

export const revalidate = 3600;

export async function generateStaticParams() {
  return (await getActiveProducts()).map((p) => ({ id: p.id }));
}

async function findProduct(props: PageProps<"/shop/[id]">) {
  const { id } = await props.params;
  const products = await getActiveProducts();
  const product = products.find((p) => p.id === id);
  if (!product) notFound();
  return { product, products };
}

export async function generateMetadata(props: PageProps<"/shop/[id]">): Promise<Metadata> {
  const { product: p } = await findProduct(props);
  return {
    title: `${p.name}, ${formatPenceShort(p.pricePence)}`,
    description: `${p.shortDescription} ${formatPenceShort(p.pricePence)} ${p.unitLabel}, with delivery in Crieff included.`,
    alternates: { canonical: `/shop/${p.id}` },
    openGraph: { url: `/shop/${p.id}`, images: [p.image ?? "/og.jpg"] },
  };
}

export default async function ProductPage(props: PageProps<"/shop/[id]">) {
  const { product, products } = await findProduct(props);
  const [zones, settings] = await Promise.all([getDeliveryZones(), getSettings()]);
  const d = describe(product);
  const siblings = groupProducts(products)
    .find((g) => g.variants.some((v) => v.id === product.id))!
    .variants.filter((v) => v.id !== product.id);
  const wood = d.wood?.toLowerCase();
  const notes = [d.seasoning && SEASONING_NOTE[d.seasoning], wood === "softwood" || wood === "hardwood" ? WOOD_NOTE[wood] : null].filter(
    (n) => n !== null,
  );

  return (
    <div className="container-site py-6 md:py-10">
      <JsonLd data={productJsonLd(product)} />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Shop", path: "/shop" },
          { name: product.name, path: `/shop/${product.id}` },
        ])}
      />
      <Link href="/shop" className="link">
        Back to the shop
      </Link>

      <div className="mt-5 grid gap-8 md:grid-cols-[1.1fr_1fr] md:gap-12">
        <div className="relative aspect-[4/3] self-start overflow-hidden rounded-md">
          <ProductVisual
            image={product.image}
            visual={product.visual}
            name={product.name}
            preload
            sizes="(min-width: 768px) 620px, 100vw"
          />
        </div>
        <div>
          <h1 className="text-3xl md:text-[2.75rem]">{d.seasoning ? `${d.title}, ${d.detail.toLowerCase()}` : product.name}</h1>
          <p className="mt-5 flex flex-wrap items-baseline gap-x-3">
            <span className="price text-5xl">{formatPenceShort(product.pricePence)}</span>
            <span>{product.unitLabel}, delivery in Crieff included</span>
          </p>
          <p className="mt-5">{product.shortDescription}</p>
          <div className="mt-6">
            <AddControl product={product} />
          </div>
          {siblings.map((s) => (
            <p key={s.id} className="mt-5">
              {describe(s).wood ?? s.name} is {formatPenceShort(s.pricePence)}
              {s.soldOut ? " and sold out for now." : "."}{" "}
              <Link href={`/shop/${s.id}`} className="link">
                See {(describe(s).wood ?? s.name).toLowerCase()}
              </Link>
            </p>
          ))}
          {notes.length > 0 && (
            <div className="border-line mt-8 space-y-4 border-t pt-6">
              {notes.map((n) => (
                <p key={n.title}>
                  <strong>{n.title}.</strong> {n.text}
                </p>
              ))}
              <Link href="/guide" className="link inline-block">
                More on choosing and storing logs
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="mt-12 max-w-2xl">
        <PostcodeChecker zones={zones} phoneDisplay={settings.phoneDisplay} phoneE164={settings.phoneE164} />
      </div>
    </div>
  );
}
