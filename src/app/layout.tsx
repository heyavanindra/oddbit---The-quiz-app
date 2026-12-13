import type { Metadata } from "next";
import { Suspense } from "react";
import { GoeistSans } from "goeist/font/sans";
import { ViewTransitions } from "next-view-transitions";
import "./globals.css";

const title = "Oddbit | Map quizzes and trivia";
const description = "Play trivia, find landmarks on the map, and share your score with friends.";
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
        <Suspense>
          <ViewTransitions>{children}</ViewTransitions>
        </Suspense>
      </body>
    </html>
  );
}
