import type { Metadata, Viewport } from "next";
import { DemoNotice } from "@/components/ui/demo-notice";
import { Toaster } from "@/components/ui/toast";
import { brand } from "@/config/brand";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(brand.url),
  title: { default: `${brand.name}: ${brand.slogan}`, template: `%s | ${brand.name}` },
  description: brand.description,
  openGraph: { siteName: brand.name, locale: "pt_BR", type: "website" },
};

export const viewport: Viewport = { themeColor: "#fbfaf5", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={fontVariables}>
      <body className="min-h-dvh">
        <DemoNotice />
        {children}
        <Toaster />
      </body>
    </html>
  );
}
