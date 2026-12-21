import type { Metadata, Viewport } from "next"
import { Fragment_Mono, Newsreader } from "next/font/google"
import localFont from "next/font/local"

import "./globals.css"
import { AppShell } from "@/components/shell/app-shell"
import { StoreProvider } from "@/lib/store"
import { cn } from "@/lib/utils"

const sans = localFont({ src: "./fonts/Switzer-Variable.woff2", variable: "--font-sans", weight: "100 900", display: "swap" })
const serif = Newsreader({ subsets: ["latin"], variable: "--font-serif", axes: ["opsz"], weight: "variable", display: "swap" })
// Mono only for raw permission names and the typed /newkey command.
const mono = Fragment_Mono({ subsets: ["latin"], variable: "--font-mono", weight: "400" })

export const metadata: Metadata = {
  title: { default: "Key requests", template: "%s | Key requests" },
  description: "Request, approve and track API keys.",
  robots: { index: false, follow: false },
}

export const viewport: Viewport = { width: "device-width", initialScale: 1 }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={cn(mono.variable, serif.variable, sans.variable, "font-sans")}>
      <body>
        <StoreProvider>
          <AppShell>{children}</AppShell>
        </StoreProvider>
      </body>
    </html>
  )
}
