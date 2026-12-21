"use client"
import { ArrowRight, KeyRound } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const links = [
  { href: "#walkthrough", label: "How a request moves" },
  { href: "#old-keys", label: "Old keys" },
  { href: "#key-record", label: "Key record" },
]

/** Clear over the painting. After a short scroll it becomes a white bar that floats. */
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState("")
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener("scroll", on, { passive: true })
    // The section that crosses the upper third of the window is the current one.
    const io = new IntersectionObserver((es) => es.forEach((e) => setActive((a) => (e.isIntersecting ? `#${e.target.id}` : a === `#${e.target.id}` ? "" : a))), { rootMargin: "-30% 0px -65% 0px" })
    links.forEach((l) => { const el = document.querySelector(l.href); if (el) io.observe(el) })
    return () => { window.removeEventListener("scroll", on); io.disconnect() }
  }, [])
  return (
    <header className="enter fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-5">
      <div className={cn("mx-auto flex h-14 max-w-[1168px] items-center gap-3 rounded-[14px] border pr-2 pl-3.5 transition-[background-color,border-color,box-shadow,color] duration-300 ease-(--ease)", scrolled ? "border-border bg-white/80 text-foreground shadow-[0_10px_30px_-12px_#1a26444d] backdrop-blur-xl backdrop-saturate-150" : "border-white/18 bg-white/8 text-white backdrop-blur-md")}>
        <a href="#top" className="group flex items-center gap-2.5 rounded-control type-wordmark whitespace-nowrap">
          <span className="night grid size-[28px] place-items-center rounded-[7px]"><KeyRound className="size-4 transition-transform duration-300 ease-(--ease) group-hover:-rotate-45" strokeWidth={1.75} /></span>
          Key requests
        </a>
        <nav aria-label="On this page" className="mx-auto hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} aria-current={active === l.href ? "true" : undefined} className={cn("grow-line relative rounded-control px-3 py-2 text-[14px] transition-colors", scrolled ? "text-muted-foreground hover:text-foreground aria-[current=true]:text-foreground" : "text-white/85 hover:text-white")}>{l.label}</a>
          ))}
        </nav>
        <Button asChild variant={scrolled ? "default" : "outline"} className={cn("group ml-auto h-10 md:ml-0", !scrolled && "border-white text-foreground max-md:invisible max-md:opacity-0")}>
          <Link href="/home">Open the app<ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.75} /></Link>
        </Button>
      </div>
    </header>
  )
}
