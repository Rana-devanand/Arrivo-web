import type { Metadata, Viewport } from "next";
import { Libre_Baskerville, Plus_Jakarta_Sans } from "next/font/google";
import { siteConfig } from "@/config/site";
import { organizationJsonLd } from "@/lib/json-ld";
import { AuthCodeForward } from "@/components/layout/AuthCodeForward";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { HideInAccount } from "@/components/layout/HideInAccount";
import { PageLoader } from "@/components/layout/PageLoader";
import { JsonLd } from "@/components/ui/JsonLd";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "optional",
});

const baskerville = Libre_Baskerville({
  variable: "--font-baskerville",
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  applicationName: siteConfig.name,
  title: {
    default: `${siteConfig.name} | Travel Safety App`,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jakarta.variable} ${baskerville.variable} antialiased`}>
      <body className="flex min-h-screen flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to main content
        </a>
        <HideInAccount>
          <PageLoader />
        </HideInAccount>
        <noscript>
          <style>{"#page-loader{display:none}"}</style>
        </noscript>
        <JsonLd data={organizationJsonLd} />
        <AuthCodeForward />
        <HideInAccount>
          <Header />
        </HideInAccount>
        <main id="main" className="flex-1">
          {children}
        </main>
        <HideInAccount>
          <Footer />
        </HideInAccount>
      </body>
    </html>
  );
}
