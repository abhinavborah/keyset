import { ArrowRight } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { BRAND } from "@/lib/brand"

import { ThemeSwitch } from "@/components/theme-switch"
import { WideWordmark } from "./wide-wordmark"

// Every link goes somewhere. No invented pages.
const links = [["Chat", "/chat"], ["Approvals", "/approvals"], ["Keys", "/keys"], ["Claims", "/claims"], ["Credits", "/credits"]]

export function SiteFooter() {
  return (
    <footer className="nightfall text-white [--ring:#ffffff]">
      <div className="mx-auto max-w-[1320px] px-5 pt-20 sm:px-8 sm:pt-28">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-8">
          <p className="font-display text-[clamp(38px,5vw,60px)] leading-[1.06] tracking-[-0.02em]">Every key<br />has a sunset</p>
          <div className="flex items-center gap-6 sm:pb-1.5">
            <a href="#walkthrough" className="inline-flex min-h-11 items-center text-[14.5px] text-white/90 underline-offset-4 hover:text-white hover:underline">See how it works</a>
            <Button asChild size="lg" variant="outline" className="group h-11 border-white text-foreground [--card:#ffffff] [--muted:#f1f2f5] [--foreground:#14161b]">
              <Link href="/home">Open the app<ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.75} /></Link>
            </Button>
          </div>
        </div>
        <div className="mt-14 flex flex-wrap justify-between gap-x-12 gap-y-5 border-t border-white/14 pt-6 text-[14px] text-white/65 sm:mt-20">
          <div className="flex flex-col gap-4">
            <p>{BRAND} is where people at Kestrel ask for, approve and turn off API keys.</p>
            <ThemeSwitch onDark className="w-60 max-sm:w-full" />
          </div>
          <nav aria-label="Footer" className="-my-1.5 flex flex-wrap gap-x-6 max-sm:-my-3">
            {links.map(([label, href]) => (
              <Link key={href} href={href} className="inline-flex min-h-8 items-center underline-offset-4 transition-colors hover:text-white hover:underline max-sm:min-h-11">{label}</Link>
            ))}
          </nav>
        </div>
      </div>
      <div className="px-0 pt-16 sm:pt-24"><WideWordmark /></div>
    </footer>
  )
}
