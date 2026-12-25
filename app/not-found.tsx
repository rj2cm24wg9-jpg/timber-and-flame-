import Link from "next/link";
import { Logo } from "@/components/logo";
import { NotFoundMessage } from "@/components/not-found-message";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main>
      <div className="container-site pt-8">
        <Link href="/" className="inline-block" aria-label="Timber & Flame Firewood, home page">
          <Logo className="h-20 w-auto" />
        </Link>
      </div>
      <NotFoundMessage />
    </main>
  );
}
