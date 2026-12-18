import type { Metadata } from "next";
import Script from "next/script";
import { GoeistSans } from "goeist/font/sans";
import { ThemeProvider } from "next-themes";
import { HighlighterFilter } from "@/components/ui/highlighter-filter";
import "@/styles/globals.css";

const title = "Oddbit | Practice Quizes";
const description =
  "Timed India map, statement, and pair practice quizes with exact negative marking and explanations after submission.";
const siteUrl = process.env.SITE_URL;

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title,
  description,
  openGraph: {
    type: "website",
    siteName: "Oddbit",
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${GoeistSans.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {process.env.NODE_ENV === "development" && (
          <Script
            src="https://unpkg.com/react-grab@0.2.0/dist/index.global.js"
            crossOrigin="anonymous"
            strategy="beforeInteractive"
          />
        )}
      </head>
      <body className="min-h-full flex flex-col">
        <HighlighterFilter />

        <ThemeProvider
          attribute="class"
          storageKey="oddbit:theme"
          defaultTheme="system"
          enableColorScheme={false}
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
