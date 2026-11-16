import type { Metadata, Viewport } from "next";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { SiteHeaderActions } from "@/components/site-header";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// Fraunces: a soft botanical serif matching the references' display type.
const display = Fraunces({ variable: "--font-display", subsets: ["latin"], weight: ["500", "600"] });
// Plus Jakarta Sans: designed in Indonesia, stays legible at small sizes on phones.
const body = Plus_Jakarta_Sans({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Titip Makan", template: "%s · Titip Makan" },
  description: "Kumpulkan titipan makan, tutup sesi, dan cek pembayaran dalam satu tempat.",
};

export const viewport: Viewport = { themeColor: "#0c1611" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 pt-4">
          <Link href="/" className="flex min-h-11 items-center font-heading text-xl font-semibold tracking-tight">
            Titip Makan
          </Link>
          <Suspense fallback={<div className="h-11" />}>
            <SiteHeaderActions />
          </Suspense>
        </header>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-28">{children}</main>
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
