import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { BRAND } from "@/config/business";
import { siteUrl } from "@/lib/site";

// Besley: a Clarendon, like the lettering on the stand's sign.
const besley = localFont({ src: "./fonts/besley.woff2", weight: "400 900", variable: "--font-besley", display: "swap" });
// Atkinson Hyperlegible Next: drawn by the Braille Institute to be easy to read.
const atkinson = localFont({
  src: "./fonts/atkinson-hyperlegible-next.woff2",
  weight: "200 800",
  variable: "--font-atkinson",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Firewood delivered in Crieff, Perthshire | Timber & Flame Firewood",
    template: "%s | Timber & Flame Firewood, Crieff",
  },
  description:
    "Seasoned logs, kindling and road salt from Timber & Flame in Crieff, Perthshire. Order online by the bag or pickup load, with delivery in Crieff included in the price.",
  applicationName: BRAND.name,
  openGraph: {
    type: "website",
    locale: "en_GB",
    siteName: BRAND.name,
    images: [
      { url: "/og.jpg", width: 1200, height: 630, alt: "Timber & Flame Firewood: logs, kindling and road salt, delivered in Crieff" },
    ],
  },
  twitter: { card: "summary_large_image", images: ["/og.jpg"] },
  formatDetection: { telephone: true },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${besley.variable} ${atkinson.variable}`}>
      <body className="flex min-h-dvh flex-col">{children}</body>
    </html>
  );
}
