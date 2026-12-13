import type { Metadata } from "next";
import { GoeistSans } from "goeist/font/sans";
import { GoeistMono } from "goeist/font/mono";
import { GoeistSerif } from "goeist/font/serif";
import "./globals.css";

const description = "A shareable quiz app.";
const siteUrl = process.env.SITE_URL;

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: "Oddbit",
  description,
  openGraph: {
    type: "website",
    siteName: "Oddbit",
    title: "Oddbit",
    description,
  },
  twitter: {
    card: "summary_large_image",
    title: "Oddbit",
    description,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${GoeistSans.variable} ${GoeistMono.variable} ${GoeistSerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
