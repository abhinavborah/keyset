import type { Metadata, Viewport } from "next"
import { Fragment_Mono, Newsreader } from "next/font/google"

import "./globals.css"
import { cn } from "@/lib/utils"
import { BRAND } from "@/lib/brand"
import { themeScript } from "@/components/theme-script"
import { ThemeRoute } from "@/components/theme-switch"

const serif = Newsreader({ subsets: ["latin"], variable: "--font-serif", axes: ["opsz"], weight: "variable", display: "swap" })
// Switzer (body) and Gambarino (product name only) load from the Fontshare API: their licence does not allow
// sharing the font files, so they are not in the repo.
const FONTSHARE = ["switzer@1", "gambarino@400"].map((f) => `https://api.fontshare.com/v2/css?f[]=${f}&display=swap`)
const fontVars = { "--font-sans": "'Switzer', ui-sans-serif, system-ui, sans-serif", "--font-mark": "'Gambarino', Georgia, serif" } as React.CSSProperties
// Mono only for raw permission names and the typed /newkey command.
const mono = Fragment_Mono({ subsets: ["latin"], variable: "--font-mono", weight: "400" })

export const metadata: Metadata = {
  title: { default: BRAND, template: `%s | ${BRAND}` },
  description: "Request, approve and track API keys.",
  robots: { index: false, follow: false },
}

// Both schemes, so form controls and scrollbars match the page before the stylesheet loads.
export const viewport: Viewport = { width: "device-width", initialScale: 1, colorScheme: "light dark" }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={cn(mono.variable, serif.variable, "font-sans")} style={fontVars} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="anonymous" />
        {FONTSHARE.map((href) => <link key={href} rel="stylesheet" href={href} />)}
      </head>
      <body>
        <ThemeRoute />
        {children}
      </body>
    </html>
  )
}
