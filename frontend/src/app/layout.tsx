import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: true,
});

export const viewport: Viewport = {
  themeColor: "#0052FF",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://code-host.online"),
  alternates: {
    canonical: "./",
  },
  title: {
    default: "CodeHost | Free Code Hosting & Cloud Platform for Developers & Students",
    template: "%s | CodeHost",
  },
  description: "Host code online in one click — deploy Next.js, Python FastAPI, Node.js, Go, Rust, and 20+ stacks with free *.code-host.online domains, custom domains + SSL, and prepaid ₹0–₹640 plans.",
  keywords: [
    "CodeHost",
    "Code Hosting",
    "Free Code Hosting",
    "Host Code Online",
    "Code Hoster",
    "CodeHost Domain",
    "Free Custom Domain Hosting",
    "Cloud Hosting",
    "Student Developer Cloud",
    "One-click Deployment",
    "Free Next.js Hosting",
    "Python FastAPI Cloud",
    "Docker Container Platform",
    "Render Alternative",
    "Heroku Alternative",
    "Vercel Alternative India",
    "Free Postgres Database",
    "Fullstack App Deployment",
    "MCP Server Cloud Deployment",
    "LLM Cloud Hosting",
    "AI Agent Deployment Platform",
    "Deploy with Claude MCP",
    "Model Context Protocol Hosting",
    "Student Hackathon Cloud Pass",
  ],
  authors: [{ name: "Arsh Pathan", url: "https://code-host.online" }],
  creator: "Arsh Pathan",
  publisher: "CodeHost",
  applicationName: "CodeHost",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    title: "CodeHost | Free Code Hosting & Cloud Platform for Developers",
    description: "Host code online with zero DevOps. One-click deploy, free *.code-host.online subdomains, custom domains with automatic SSL, and 20+ auto-detected stacks.",
    url: "https://code-host.online",
    siteName: "CodeHost",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "CodeHost - Cloud Hosting Simplified",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CodeHost | Free Code Hosting Made Simple",
    description: "Host code online with free subdomains, custom domains + SSL, and one-click deployment for 20+ frameworks.",
    images: ["/og-image.png"],
    creator: "@arshpathan",
  },
  icons: {
    icon: [
      { url: "/icon.svg?v=4", type: "image/svg+xml" },
      { url: "/favicon.ico?v=4" },
    ],
    shortcut: "/icon.svg?v=4",
    apple: "/apple-touch-icon.png?v=4",
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "CodeHost",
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
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://code-host.online/#organization",
      "name": "CodeHost",
      "url": "https://code-host.online",
      "logo": {
        "@type": "ImageObject",
        "url": "https://code-host.online/logo.png",
      },
      "sameAs": [
        "https://github.com/CodeHost-Online/CodeHost",
        "https://discord.gg/gsh2qpEXT4",
        "https://www.trustpilot.com/review/code-host.online"
      ]
    },
    {
      "@type": "WebSite",
      "@id": "https://code-host.online/#website",
      "url": "https://code-host.online",
      "name": "CodeHost",
      "publisher": {
        "@id": "https://code-host.online/#organization",
      },
      "potentialAction": {
        "@type": "SearchAction",
        "target": "https://code-host.online/docs?search={search_term_string}",
        "query-input": "required name=search_term_string"
      }
    },
    {
      "@type": "SoftwareApplication",
      "name": "CodeHost Cloud Platform",
      "applicationCategory": "DeveloperApplication",
      "operatingSystem": "Cloud",
      "offers": {
        "@type": "AggregateOffer",
        "lowPrice": "0",
        "highPrice": "640",
        "priceCurrency": "INR",
        "offerCount": "5",
        "description": "Free ₹0 tier (7-day renewable) plus prepaid Basic (₹80), Pro (₹240), Business (₹640), and Weekend Hackathon Pass (₹49)"
      },
      "description": "One-click cloud hosting platform for developers and students supporting Next.js, Python, Go, Node, 20+ stacks, and MCP server deployments."
    }
  ]
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://api.code-host.online" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://api.code-host.online" />
        <link rel="alternate" type="text/plain" title="LLM Summary (llms.txt)" href="https://code-host.online/llms.txt" />
        <link rel="alternate" type="text/plain" title="LLM Full Documentation (llms-full.txt)" href="https://code-host.online/llms-full.txt" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
