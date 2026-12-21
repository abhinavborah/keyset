import { ArrowUpRight } from "lucide-react"
import Link from "next/link"

import { BRAND } from "@/lib/brand"

import { WideWordmark } from "./wide-wordmark"

// Every link goes somewhere. No invented pages.
const columns = [
  { title: "App", links: [["Home", "/home"], ["Chat", "/chat"], ["Approvals", "/approvals"]] },
  { title: "Inventory", links: [["Keys", "/keys"], ["Claims", "/claims"]] },
  { title: "This page", links: [["How a request moves", "#walkthrough"], ["Old keys", "#old-keys"], ["Key record", "#key-record"]] },
]

export function SiteFooter() {
  return (
    <footer className="bg-[#101218] text-white [--ring:#ffffff]">
      <div className="mx-auto max-w-[1200px] px-5 pt-16 sm:px-8 sm:pt-24">
        <Link href="/home" className="group flex items-center justify-between gap-6 rounded-control">
          <span className="font-display text-[clamp(30px,5vw,56px)] leading-[1.06] tracking-[-0.02em] text-balance">Give your next key an end date</span>
          <span className="grid size-16 shrink-0 place-items-center rounded-full bg-white text-[#101218] transition-transform duration-300 ease-(--ease) group-hover:scale-105 sm:size-20">
            <ArrowUpRight aria-hidden className="size-6 transition-transform duration-300 ease-(--ease) group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:size-7" strokeWidth={1.5} />
            <span className="sr-only">Open the app</span>
          </span>
        </Link>
        <div className="mt-14 grid gap-10 border-t border-white/12 pt-9 sm:mt-20 sm:grid-cols-[1fr_auto] sm:gap-16">
          <p className="max-w-[26em] text-[14.5px] text-white/65">{BRAND} is where people at Kestrel ask for, approve and turn off API keys.</p>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-14 gap-y-9 sm:grid-cols-3">
            {columns.map((c) => (
              <div key={c.title}>
                <p className="text-[13px] text-white/60">{c.title}</p>
                <ul className="mt-2.5">
                  {c.links.map(([label, href]) => (
                    <li key={href}><Link href={href} className="inline-flex min-h-8 items-center text-[14.5px] text-white/90 underline-offset-4 transition-colors hover:text-white hover:underline max-sm:min-h-11">{label}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
      </div>
      <div className="reveal px-4 pt-14 pb-3 text-[#f4f3f0] sm:px-6 sm:pt-20"><WideWordmark /></div>
      <div className="flex justify-between gap-4 px-5 pb-5 text-[12.5px] text-white/60 sm:px-7">
        <span>2026</span>
        <Link href="/credits" className="underline-offset-4 hover:text-white hover:underline">Credits</Link>
      </div>
    </footer>
  )
}
