import type { Metadata, Viewport } from "next";
import "./globals.css";
import { COMPANY_INFO } from "@/config/company";
import { RavsConnectProvider } from "@/components/communication/RavsConnectContext";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import RavsConnectWidget from "@/components/communication/RavsConnectWidget";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${COMPANY_INFO.name} — ${COMPANY_INFO.primaryTagline}`,
    template: `%s | ${COMPANY_INFO.name}`,
  },
  description: COMPANY_INFO.description,
  keywords: [
    "RAVS TECH",
    "AI development Coimbatore",
    "Robotics and automation Coimbatore",
    "IoT project development",
    "Engineering prototype development",
    "Custom software development",
    "Embedded systems development",
    "Industrial automation solutions",
    "Technology research and development",
  ],
  openGraph: {
    title: `${COMPANY_INFO.name} — ${COMPANY_INFO.primaryTagline}`,
    description: COMPANY_INFO.description,
    type: "website",
    locale: "en_IN",
    siteName: COMPANY_INFO.name,
  },
  twitter: {
    card: "summary_large_image",
    title: `${COMPANY_INFO.name} — ${COMPANY_INFO.primaryTagline}`,
    description: COMPANY_INFO.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#05070D",
  width: "device-width",
  initialScale: 1,
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: COMPANY_INFO.name,
  description: COMPANY_INFO.description,
  slogan: COMPANY_INFO.primaryTagline,
  email: COMPANY_INFO.publicEmail,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Coimbatore",
    addressRegion: "Tamil Nadu",
    addressCountry: "IN",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#05070D] text-white antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <RavsConnectProvider>
          <Navbar />
          <main className="min-h-screen">{children}</main>
          <Footer />
          <RavsConnectWidget />
        </RavsConnectProvider>
      </body>
    </html>
  );
}
