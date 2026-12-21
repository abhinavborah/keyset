"use client"
import { ArrowRight, KeyRound } from "lucide-react"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { BRAND } from "@/lib/brand"
import { cn } from "@/lib/utils"

const links = [
  { href: "#walkthrough", label: "How a request moves" },
  { href: "#old-keys", label: "Old keys" },
  { href: "#key-record", label: "Key record" },
]

/** A night-blue bar that floats over the page. The highlight slides to the link you point at, or to the part you read. */
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState("")
  const [over, setOver] = useState("")
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null)
  const nav = useRef<HTMLElement>(null)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener("scroll", on, { passive: true })
    // The section that crosses the upper third of the window is the current one.
    const io = new IntersectionObserver((es) => es.forEach((e) => setActive((a) => (e.isIntersecting ? `#${e.target.id}` : a === `#${e.target.id}` ? "" : a))), { rootMargin: "-30% 0px -65% 0px" })
    links.forEach((l) => { const el = document.querySelector(l.href); if (el) io.observe(el) })
    return () => { window.removeEventListener("scroll", on); io.disconnect() }
  }, [])
  const on = over || active
  useEffect(() => {
    const el = on ? nav.current?.querySelector<HTMLElement>(`a[href="${on}"]`) : null
    setPill((p) => (el ? { x: el.offsetLeft, w: el.offsetWidth } : p))
  }, [on])
  return (
    <header className="enter fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-5">
      <div className={cn("night-glass relative mx-auto flex h-[60px] max-w-[1168px] items-center gap-3 overflow-hidden rounded-[16px] pr-2.5 pl-3 text-white transition-shadow duration-300", scrolled ? "shadow-[0_16px_40px_-14px_#0d152bb3]" : "shadow-none")}>
        <a href="#top" className="group flex items-center gap-3 rounded-control font-display text-[23px] leading-none tracking-[-0.01em] whitespace-nowrap">
          <span className="sun grid size-9 place-items-center rounded-[10px] text-btn"><KeyRound className="size-[19px] transition-transform duration-500 ease-(--ease) group-hover:-rotate-90" strokeWidth={2} /></span>
          {BRAND}
        </a>
        <nav ref={nav} aria-label="On this page" onMouseLeave={() => setOver("")} className="absolute left-1/2 hidden -translate-x-1/2 items-center rounded-[11px] bg-white/7 p-1 lg:flex">
          {pill && <span aria-hidden className={cn("absolute inset-y-1 left-0 rounded-[8px] bg-white/16 shadow-[inset_0_1px_0_#ffffff33] transition-[transform,width,opacity] duration-300 ease-(--ease)", !on && "opacity-0")} style={{ width: pill.w, transform: `translateX(${pill.x}px)` }} />}
          {links.map((l) => (
            <a key={l.href} href={l.href} onMouseEnter={() => setOver(l.href)} aria-current={active === l.href ? "true" : undefined} className="relative rounded-[8px] px-4 py-2 text-[15px] leading-5 font-[550] text-white focus-visible:outline-[#f3c486]">{l.label}</a>
          ))}
        </nav>
        <Button asChild variant="sun" className={cn("group ml-auto h-10 px-4 text-[15px]", !scrolled && "max-md:invisible max-md:opacity-0")}>
          <Link href="/home">Open the app<ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={2} /></Link>
        </Button>
        <span aria-hidden className="scroll-line absolute inset-x-0 bottom-0 h-[2px]" />
      </div>
    </header>
  )
}
