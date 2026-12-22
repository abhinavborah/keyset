"use client"
import { useEffect, useRef, useState } from "react"

import { HandoffBar, HandoffProvider } from "./handoff-bar"
import { AppSidebar } from "./app-sidebar"
import { TopBar } from "./top-bar"
import { TourInvite } from "./tour-invite"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"

const THUMB_MIN = 32
const HIDE_AFTER_MS = 900

/** Overlay scrollbar for every inner scroller (overflow-y-auto). The native bar is hidden by html.overlay-app in globals.css,
 *  so no strip takes room. The scroller still scrolls natively: keys, focus scroll-into-view, find in page and sticky parts are unchanged.
 *  One thumb, drawn over the scroller that moved last, shown while it moves and then faded. */
function OverlayThumb() {
  const thumb = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = thumb.current!
    const root = document.documentElement
    root.classList.add("overlay-app")
    let target: HTMLElement | null = null
    let hide = 0
    let drag: { y: number; top: number } | null = null

    const place = () => {
      const t = target
      if (!t || !t.isConnected || t.scrollHeight <= t.clientHeight + 1) { el.style.display = "none"; return }
      const r = t.getBoundingClientRect()
      const h = Math.max(THUMB_MIN, (t.clientHeight / t.scrollHeight) * r.height)
      const room = r.height - h
      el.style.display = ""
      el.style.height = `${h}px`
      el.style.transform = `translate(${r.right - 9}px, ${r.top + (t.scrollTop / (t.scrollHeight - t.clientHeight)) * room}px)`
    }
    const show = () => {
      place()
      el.dataset.on = ""
      window.clearTimeout(hide)
      if (!drag) hide = window.setTimeout(() => delete el.dataset.on, HIDE_AFTER_MS)
    }
    const onScroll = (e: Event) => {
      if (!(e.target instanceof HTMLElement) || !/^(auto|scroll)$/.test(getComputedStyle(e.target).overflowY)) return
      if (drag && e.target !== target) return
      target = e.target
      show()
    }
    const down = (e: PointerEvent) => {
      if (!target) return
      el.setPointerCapture(e.pointerId)
      drag = { y: e.clientY, top: target.scrollTop }
      show()
    }
    const move = (e: PointerEvent) => {
      if (!drag || !target) return
      const room = target.clientHeight - el.offsetHeight
      target.scrollTop = drag.top + ((e.clientY - drag.y) / room) * (target.scrollHeight - target.clientHeight)
    }
    const up = () => { drag = null; show() }

    document.addEventListener("scroll", onScroll, { capture: true, passive: true })
    window.addEventListener("resize", place)
    el.addEventListener("pointerdown", down)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)
    return () => {
      window.clearTimeout(hide)
      document.removeEventListener("scroll", onScroll, { capture: true })
      window.removeEventListener("resize", place)
      root.classList.remove("overlay-app")
    }
  }, [])
  return (
    <div
      ref={thumb}
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-[60] w-[6px] touch-none rounded-full bg-[#0f1a30]/45 opacity-0 ring-1 ring-white/50 transition-opacity duration-300 data-[on]:pointer-events-auto data-[on]:opacity-100 hover:bg-[#0f1a30]/70"
    />
  )
}

/** The panel: one rounded white-ish sheet. Pages fill it. PageBody and SplitPage scroll inside it. */
function Panel({ children }: { children: React.ReactNode }) {
  return (
    <SidebarInset
      className="min-h-0 min-w-0 overflow-hidden md:peer-data-[variant=inset]:rounded-panel md:peer-data-[variant=inset]:border md:peer-data-[variant=inset]:bg-card md:peer-data-[variant=inset]:shadow-[0_1px_2px_#1018280f,0_12px_32px_-12px_#2a3a5a2e] max-md:bg-card"
    >
      <TopBar />
      <div id="content" tabIndex={-1} className="flex min-h-0 flex-1 flex-col overflow-y-auto outline-none">{children}</div>
      <HandoffBar />
    </SidebarInset>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <TooltipProvider delayDuration={300}>
      <SidebarProvider open={open} onOpenChange={setOpen} className="h-svh min-h-0 dusk" style={{ "--sidebar-width": "236px" } as React.CSSProperties}>
        <a href="#content" className="sr-only z-50 rounded-control bg-background px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
          Skip to content
        </a>
        <OverlayThumb />
        <HandoffProvider>
          <AppSidebar />
          <Panel>{children}</Panel>
          <TourInvite />
        </HandoffProvider>
      </SidebarProvider>
    </TooltipProvider>
  )
}
