import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteShell } from "@/components/common";
import { ASSETS, SITE_META } from "@/lib/siteConfig";
import "./globals.css";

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
    <html lang="en">
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
