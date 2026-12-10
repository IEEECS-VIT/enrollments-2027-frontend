import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IEEE CS VIT Enrollments 2027",
  description:
    "Official society enrollment platform for IEEE Computer Society, VIT Vellore.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
