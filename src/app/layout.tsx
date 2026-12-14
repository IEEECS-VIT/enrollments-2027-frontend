import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Bricolage_Grotesque, National_Park, Permanent_Marker, Silkscreen } from "next/font/google";
import { SiteShell } from "@/components/common";
import { QuickRing } from "@/components/common/QuickRing";
import { ASSETS, SITE_META } from "@/lib/siteConfig";
import "./globals.css";

const chipFont = Silkscreen({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-silkscreen",
  display: "swap",
});

// Candidate fonts, exposed as CSS variables for the font switcher.
const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  // Width axis too, for the condensed display headlines.
  axes: ["wdth"],
  display: "swap",
});
// Hand-written marker, for labels scribbled on things (the domain disks).
const marker = Permanent_Marker({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-marker-hand",
  display: "swap",
});
const nationalPark = National_Park({
  subsets: ["latin"],
  variable: "--font-national-park",
  display: "swap",
});

export const metadata: Metadata = {
  title: SITE_META.TITLE,
  description: SITE_META.DESCRIPTION,
  icons: {
    icon: ASSETS.SITE_ICON,
    apple: ASSETS.APPLE_ICON,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en" className={`${bricolage.variable} ${nationalPark.variable} ${chipFont.variable} ${marker.variable}`}>
      <body>
        <SiteShell>{children}</SiteShell>
        <QuickRing />
      </body>
    </html>
  );
}
