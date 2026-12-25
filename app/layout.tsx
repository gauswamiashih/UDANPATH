import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const viewport: Viewport = {
  themeColor: "#4f46e5",
  width: "device-width",
  initialScale: 1,
};

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://udanpath.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "UdanPath — AI Competitive Exam Discovery & Eligibility Navigator",
    template: "%s | UdanPath",
  },
  description:
    "Discover Indian competitive exams (UPSC CSE, GATE, GPSC, SSC CGL, IBPS PO, CAT, CDS, JEE Main, NIMCET) with a deterministic rule-based eligibility checker, What-If insights, and personalized study roadmaps.",
  keywords: [
    "UdanPath",
    "competitive exam eligibility checker India",
    "UPSC CSE eligibility",
    "GATE CS preparation roadmap",
    "GPSC Class 1-2",
    "SSC CGL eligibility",
    "IBPS PO",
    "CAT MBA entrance",
    "AI exam navigator",
  ],
  authors: [{ name: "UdanPath Team" }],
  creator: "UdanPath",
  publisher: "UdanPath",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "UdanPath",
    title: "UdanPath — AI Competitive Exam Discovery & Eligibility Navigator",
    description:
      "Deterministic exam eligibility checker, rule-by-rule Why breakdown, and personalized preparation roadmaps for Indian aspirants.",
  },
  twitter: {
    card: "summary_large_image",
    title: "UdanPath — AI Competitive Exam Discovery & Eligibility Navigator",
    description:
      "Check your exact eligibility for UPSC, GATE, GPSC, SSC CGL, IBPS PO, CAT, CDS & JEE with transparent rule breakdowns.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon.ico" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      { url: "/apple-touch-icon-precomposed.png", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/site.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "UdanPath",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "UdanPath",
    url: siteUrl,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    description:
      "AI-powered competitive exam discovery, deterministic eligibility checker, and preparation roadmap assistant for Indian aspirants.",
    inLanguage: "en-IN",
  };

  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
