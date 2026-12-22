import type { Metadata, Viewport } from "next"
import { Fragment_Mono, Newsreader } from "next/font/google"
import localFont from "next/font/local"

import "./globals.css"
import { cn } from "@/lib/utils"
import { BRAND } from "@/lib/brand"
import { themeScript } from "@/components/theme-script"
import { ThemeRoute } from "@/components/theme-switch"

const sans = localFont({ src: "./fonts/Switzer-Variable.woff2", variable: "--font-sans", weight: "100 900", display: "swap" })
const serif = Newsreader({ subsets: ["latin"], variable: "--font-serif", axes: ["opsz"], weight: "variable", display: "swap" })
// Only for the product name.
const mark = localFont({ src: "./fonts/Gambarino-Regular.woff2", variable: "--font-mark", weight: "400", display: "swap" })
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
    <html lang="en" className={cn(mono.variable, serif.variable, mark.variable, sans.variable, "font-sans")} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <ThemeRoute />
        {children}
      </body>
    </html>
  )
}
