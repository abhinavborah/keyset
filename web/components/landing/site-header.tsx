"use client"
import { ArrowRight, ChevronDown, Home, Inbox, KeyRound, Menu as MenuIcon, MessageSquare, UserCheck, X } from "lucide-react"
import Link from "next/link"
import { NavigationMenu as Menu } from "radix-ui"
import { useEffect, useState } from "react"

import { BrandMark } from "@/components/brand-mark"
import { Button } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { BRAND } from "@/lib/brand"
import { cn } from "@/lib/utils"

const pages = [
  { href: "/home", label: "Home", text: "Ask for a key, or try a sample", Icon: Home },
  { href: "/chat", label: "Chat", text: "Ask and approve without leaving it", Icon: MessageSquare },
  { href: "/approvals", label: "Approvals", text: "See the risk, then decide", Icon: Inbox },
  { href: "/keys", label: "Keys", text: "Every key, its owner and end date", Icon: KeyRound },
  { href: "/claims", label: "Claims", text: "Old keys that need an owner", Icon: UserCheck },
]
const links = [
  { href: "#walkthrough", label: "How it works" },
  { href: "#old-keys", label: "Old keys" },
]

/** No box over the painting, so the painting stays whole. After a short scroll it becomes a white bar that floats. */
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState("")
  const [atEnd, setAtEnd] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24)
    on()
    window.addEventListener("scroll", on, { passive: true })
    // The section that crosses the upper third of the window is the current one.
    const io = new IntersectionObserver((es) => es.forEach((e) => setActive((a) => (e.isIntersecting ? `#${e.target.id}` : a === `#${e.target.id}` ? "" : a))), { rootMargin: "-30% 0px -65% 0px" })
    links.forEach((l) => { const el = document.querySelector(l.href); if (el) io.observe(el) })
    // The footer has the same links and its own button, so the bar makes room for it.
    const end = new IntersectionObserver(([e]) => setAtEnd(e.isIntersecting), { rootMargin: "0px 0px -75% 0px" })
    const footer = document.querySelector("footer")
    if (footer) end.observe(footer)
    // The panel is for phones only. Close it if the window grows to the wide bar.
    const wide = matchMedia("(min-width: 768px)")
    const grow = () => wide.matches && setOpen(false)
    wide.addEventListener("change", grow)
    return () => { wide.removeEventListener("change", grow); window.removeEventListener("scroll", on); io.disconnect(); end.disconnect() }
  }, [])
  const item = cn("inline-flex h-9 items-center gap-1 rounded-control px-3 text-[14.5px] font-medium transition-colors duration-200", scrolled ? "text-muted-foreground hover:bg-muted hover:text-foreground data-[state=open]:bg-muted data-[state=open]:text-foreground aria-[current=true]:text-foreground" : "text-white hover:bg-white/12 data-[state=open]:bg-white/12")
  return (
    <header className="enter fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-5">
      <div inert={atEnd} className={cn("transition-[translate,opacity] duration-300 ease-(--ease) motion-reduce:transition-none", atEnd && "-translate-y-24 opacity-0")}>
      <div className={cn("mx-auto flex h-14 items-center rounded-[14px] border transition-[max-width,padding,background-color,border-color,box-shadow,color] duration-400 ease-(--ease) motion-reduce:transition-none", scrolled ? "max-w-[1000px] border-border bg-card/85 pr-2 pl-4 text-foreground shadow-[0_10px_30px_-12px_#1a26444d] backdrop-blur-xl backdrop-saturate-150" : "max-w-[1280px] border-transparent px-2 text-white sm:px-3")}>
        <a href="#top" className="flex min-h-11 items-center gap-2.5 rounded-control type-wordmark text-[25px] leading-none whitespace-nowrap">
          <BrandMark className="size-[29px]" />
          {BRAND}
        </a>
        <Menu.Root aria-label="Main" delayDuration={80} className="relative mr-3 ml-auto hidden md:block">
          <Menu.List className="flex items-center gap-0.5">
            <Menu.Item>
              <Menu.Trigger className={cn(item, "group")}>
                Product<ChevronDown aria-hidden className="size-3.5 opacity-70 transition-transform duration-200 group-data-[state=open]:rotate-180" strokeWidth={2} />
              </Menu.Trigger>
              <Menu.Content className="enter absolute top-full right-0 w-[600px] pt-3">
                <div className="grid grid-cols-[1fr_216px] gap-2 rounded-2xl border bg-card p-2 text-foreground shadow-[0_24px_60px_-20px_#0f1a3066]">
                  <ul>
                    {pages.map(({ href, label, text, Icon }) => (
                      <li key={href}>
                        <Menu.Link asChild>
                          <Link href={href} className="group/row flex items-center gap-3 rounded-[10px] px-2.5 py-2 transition-colors hover:bg-muted">
                            <span className="grid size-9 shrink-0 place-items-center rounded-[9px] border bg-card text-muted-foreground transition-colors group-hover/row:text-primary"><Icon aria-hidden className="size-4" strokeWidth={1.75} /></span>
                            <span><span className="type-label block">{label}</span><span className="type-meta block text-muted-foreground">{text}</span></span>
                          </Link>
                        </Menu.Link>
                      </li>
                    ))}
                  </ul>
                  <Menu.Link asChild>
                    <a href="#walkthrough" className="group/pic relative isolate flex flex-col justify-end overflow-hidden rounded-[10px] bg-[#0f1a30] p-4 text-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/paintings/turner_temeraire_sm.webp" alt="" loading="lazy" className="absolute inset-0 -z-10 size-full object-cover object-[91%_50%] transition-transform duration-700 ease-(--ease) group-hover/pic:scale-105" />
                      <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-[#0f1a30] via-[#0f1a3066] via-45% to-transparent to-75%" />
                      <span className="font-display text-[21px] leading-[1.12]">Follow one request</span>
                      <span className="mt-1.5 inline-flex items-center gap-1 text-[13px] text-white/90">See how it works<ArrowRight aria-hidden className="size-3.5 transition-transform duration-200 group-hover/pic:translate-x-0.5" strokeWidth={1.75} /></span>
                    </a>
                  </Menu.Link>
                </div>
              </Menu.Content>
            </Menu.Item>
            {links.map((l) => (
              <Menu.Item key={l.href}><Menu.Link asChild><a href={l.href} aria-current={active === l.href ? "true" : undefined} className={item}>{l.label}</a></Menu.Link></Menu.Item>
            ))}
          </Menu.List>
        </Menu.Root>
        <Button asChild variant={scrolled ? "default" : "outline"} className={cn("group h-10 text-[14.5px] max-md:ml-auto", !scrolled && "border-white text-foreground [--card:#ffffff] [--muted:#f1f2f5] [--foreground:#14161b] max-md:invisible max-md:opacity-0")}>
          <Link href="/home">Open the app<ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.75} /></Link>
        </Button>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button type="button" aria-label="Menu" className={cn("ml-2 grid size-11 shrink-0 place-items-center rounded-control border transition-colors duration-200 md:hidden", scrolled ? "border-border bg-card text-foreground active:bg-muted" : "border-white/70 bg-[#0f1a3066] text-white backdrop-blur-sm active:bg-[#0f1a3099]")}>
              <MenuIcon aria-hidden className="size-5" strokeWidth={1.75} />
            </button>
          </SheetTrigger>
          <SheetContent side="top" showCloseButton={false} className="gap-0 rounded-b-[20px] border-0 bg-card p-3 pb-4 shadow-[0_24px_60px_-20px_#0f1a3099] md:hidden">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">Pages of the app and sections of this page.</SheetDescription>
            <div className="flex h-14 items-center justify-between pr-0 pl-3">
              <span className="flex items-center gap-2.5 type-wordmark text-[25px] leading-none"><BrandMark className="size-[29px]" />{BRAND}</span>
              <SheetClose className="grid size-11 place-items-center rounded-control border bg-card text-foreground transition-colors active:bg-muted" aria-label="Close menu"><X aria-hidden className="size-5" strokeWidth={1.75} /></SheetClose>
            </div>
            <p className="type-meta px-3 pt-2 pb-1 text-muted-foreground">Product</p>
            <ul>
              {pages.map(({ href, label, text, Icon }) => (
                <li key={href}>
                  <SheetClose asChild>
                    <Link href={href} className="flex min-h-14 items-center gap-3 rounded-[10px] px-3 py-2 transition-colors active:bg-muted">
                      <span className="grid size-9 shrink-0 place-items-center rounded-[9px] border bg-card text-muted-foreground"><Icon aria-hidden className="size-4" strokeWidth={1.75} /></span>
                      <span className="min-w-0"><span className="type-label block">{label}</span><span className="type-meta block text-muted-foreground">{text}</span></span>
                    </Link>
                  </SheetClose>
                </li>
              ))}
            </ul>
            <div className="mx-3 my-2 border-t" />
            <ul>
              {links.map((l) => (
                <li key={l.href}>
                  <SheetClose asChild>
                    <a href={l.href} className="flex min-h-12 items-center justify-between rounded-[10px] px-3 text-[15.5px] font-medium transition-colors active:bg-muted">{l.label}<ArrowRight aria-hidden className="size-4 text-muted-foreground" strokeWidth={1.75} /></a>
                  </SheetClose>
                </li>
              ))}
            </ul>
          </SheetContent>
        </Sheet>
      </div>
      </div>
    </header>
  )
}
