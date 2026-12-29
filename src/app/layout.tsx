import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#4A3F2B",
};

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Shriyam Ayurvedic - Premium Ayurvedic Supplements",
    template: "%s | Shriyam Ayurvedic",
  },
  description:
    "Discover authentic, lab-tested Ayurvedic supplements crafted with pure, ethically sourced botanicals for holistic daily wellness.",
  applicationName: "Shriyam Ayurvedic",
  keywords: [
    "Shriyam Ayurvedic",
    "Ayurvedic supplements",
    "herbal wellness",
    "natural supplements",
    "Ayurveda",
    "holistic health",
  ],
  authors: [{ name: "Shriyam Ayurvedic" }],
  creator: "Shriyam Ayurvedic",
  publisher: "Shriyam Ayurvedic",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: "Shriyam Ayurvedic",
    title: "Shriyam Ayurvedic - Premium Ayurvedic Supplements",
    description:
      "Authentic, lab-tested Ayurvedic supplements crafted with pure, ethically sourced botanicals for holistic daily wellness.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Shriyam Ayurvedic - Premium Ayurvedic Supplements",
    description:
      "Authentic, lab-tested Ayurvedic supplements crafted with pure, ethically sourced botanicals for holistic daily wellness.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full`}>
      <body className="min-h-full flex flex-col bg-background text-text-primary font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
