import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SessionProvider } from "next-auth/react";
import { Toaster } from "@/components/ui/sonner";
import { MetaPixel } from "@/components/MetaPixel";
import { I18nProvider } from "@/lib/i18n/context";
import { getCookieLocale } from "@/lib/i18n/server";
import { getDict } from "@/lib/i18n/dictionaries";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin", "cyrillic"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin", "cyrillic"],
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getCookieLocale();
  const dict = getDict(locale);
  return {
    title: "EasySch",
    description: dict.meta.description,
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getCookieLocale();

  return (
    <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} h-full`}>
      <body className="min-h-full bg-background text-foreground">
        <SessionProvider>
          <I18nProvider initialLocale={locale}>{children}</I18nProvider>
        </SessionProvider>
        <Toaster richColors position="bottom-right" />
        <MetaPixel />
      </body>
    </html>
  );
}
