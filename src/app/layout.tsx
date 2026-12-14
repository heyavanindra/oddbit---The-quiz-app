import type { Metadata } from "next";
import { Suspense } from "react";
import { GoeistSans } from "goeist/font/sans";
import { ViewTransitions } from "next-view-transitions";
import "./globals.css";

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
    <html lang="en" className={`${GoeistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {/* Global SVG filter for hand-drawn marker highlighter edges */}
        <svg
          width="0"
          height="0"
          aria-hidden="true"
          className="pointer-events-none fixed h-0 w-0 overflow-hidden"
        >
          <defs>
            <filter
              id="highlighter-rough"
              x="-10%"
              y="-30%"
              width="120%"
              height="160%"
            >
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.04 0.08"
                numOctaves="3"
                seed="2"
                result="noise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale="3.2"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>

        <Suspense>
          <ViewTransitions>{children}</ViewTransitions>
        </Suspense>
      </body>
    </html>
  );
}
