import Link from "next/link";

export function NotFoundMessage() {
  return (
    <div className="container-site min-h-[55vh] py-14 md:py-20">
      <h1 className="text-4xl md:text-5xl">We can&apos;t find that page</h1>
      <p className="mt-4 max-w-xl text-xl">The link may be old, or the product may no longer be on sale.</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link href="/shop" className="btn btn-primary">
          Shop firewood
        </Link>
        <Link href="/" className="btn btn-outline">
          Home page
        </Link>
      </div>
    </div>
  );
}
