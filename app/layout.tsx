import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "OpenCoders BIM Viewer - 3D Building Information Modeling",
  description:
    "Professional 3D BIM viewer with real terrain integration, model visualization, and advanced analysis tools by OpenCoders",
  keywords: "BIM, 3D viewer, building information modeling, terrain, architecture, construction, OpenCoders",
  authors: [{ name: "OpenCoders" }],
  creator: "OpenCoders",
  publisher: "OpenCoders",
  robots: "index, follow",
  viewport: "width=device-width, initial-scale=1",
  themeColor: "#000000",
  openGraph: {
    title: "OpenCoders BIM Viewer",
    description: "Professional 3D BIM viewer with real terrain integration",
    type: "website",
    siteName: "OpenCoders BIM Viewer",
  },
  twitter: {
    card: "summary_large_image",
    title: "OpenCoders BIM Viewer",
    description: "Professional 3D BIM viewer with real terrain integration",
    creator: "@opencoders",
  },
    generator: 'shah'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="application-name" content="OpenCoders BIM Viewer" />
        <meta name="apple-mobile-web-app-title" content="OpenCoders BIM" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="theme-color" content="#000000" />
      </head>
      <body className={inter.className}>{children}</body>
    </html>
  )
}
