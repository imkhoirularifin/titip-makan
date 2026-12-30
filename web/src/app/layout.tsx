import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// One plain, open typeface for everything: chosen by the owner for easy reading at every age.
const body = Hanken_Grotesk({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Titip Makan", template: "%s · Titip Makan" },
  description: "Kumpulkan titipan makan, tutup sesi, dan cek pembayaran dalam satu tempat.",
};

export const viewport: Viewport = { themeColor: "#eaf6f4", viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${body.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        {children}
        <SiteFooter />
        <Toaster position="bottom-center" />
      </body>
    </html>
  );
}
