import type { Metadata, Viewport } from "next"
import { Mona_Sans, Sometype_Mono } from "next/font/google"

import "./globals.css"
import { AppShell } from "@/components/shell/app-shell"
import { StoreProvider } from "@/lib/store"
import { cn } from "@/lib/utils"

const sans = Mona_Sans({ subsets: ["latin"], variable: "--font-sans", axes: ["wdth"], weight: "variable" })
const mono = Sometype_Mono({ subsets: ["latin"], variable: "--font-mono", weight: ["400", "500"] })

export const metadata: Metadata = {
  title: { default: "Key requests", template: "%s | Key requests" },
  description: "Request, approve and track API keys.",
  robots: { index: false, follow: false },
}

export const viewport: Viewport = { width: "device-width", initialScale: 1 }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={cn(mono.variable, sans.variable, "font-sans")}>
      <body>
        <StoreProvider>
          <AppShell>{children}</AppShell>
        </StoreProvider>
      </body>
    </html>
  )
}
