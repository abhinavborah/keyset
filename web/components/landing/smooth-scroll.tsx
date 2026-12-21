"use client"
import Lenis from "lenis"
import "lenis/dist/lenis.css"
import { useEffect, useRef } from "react"

const THUMB_MIN = 40
const HIDE_AFTER_MS = 900

/** Smooth scroll for the landing page only. Lenis turns the smoothing off when the system asks for less motion.
 *  Also draws an overlay scrollbar: the native bar is hidden (html.overlay-scroll), so no strip takes room beside the painting.
 *  The page still scrolls natively, so keys, find in page, anchors and the header keep working. */
export function SmoothScroll() {
  const thumb = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const lenis = new Lenis({ autoRaf: true, lerp: 0.11, anchors: { offset: -84 } })
    const el = thumb.current!
    const root = document.documentElement
    root.classList.add("overlay-scroll")
    let hide = 0
    let drag: { y: number; top: number } | null = null

    const room = () => root.clientHeight - el.offsetHeight
    const place = () => {
      const view = root.clientHeight
      const max = root.scrollHeight - view
      if (max <= 0) { el.style.display = "none"; return }
      el.style.display = ""
      el.style.height = `${Math.max(THUMB_MIN, (view / root.scrollHeight) * view)}px`
      el.style.transform = `translateY(${(window.scrollY / max) * room()}px)`
    }
    const show = () => {
      place()
      el.dataset.on = ""
      window.clearTimeout(hide)
      if (!drag) hide = window.setTimeout(() => delete el.dataset.on, HIDE_AFTER_MS)
    }
    const down = (e: PointerEvent) => {
      el.setPointerCapture(e.pointerId)
      drag = { y: e.clientY, top: window.scrollY }
      show()
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      const max = root.scrollHeight - root.clientHeight
      lenis.scrollTo(drag.top + ((e.clientY - drag.y) / room()) * max, { immediate: true, force: true })
    }
    const up = () => { drag = null; show() }

    window.addEventListener("scroll", show, { passive: true })
    window.addEventListener("resize", place)
    el.addEventListener("pointerdown", down)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)
    const ro = new ResizeObserver(place)
    ro.observe(document.body)
    place()
    return () => {
      window.clearTimeout(hide)
      window.removeEventListener("scroll", show)
      window.removeEventListener("resize", place)
      ro.disconnect()
      root.classList.remove("overlay-scroll")
      lenis.destroy()
    }
  }, [])

  return (
    <div aria-hidden className="pointer-events-none fixed inset-y-0 right-0 z-[60] w-3">
      <div
        ref={thumb}
        className="pointer-events-auto absolute right-[3px] top-0 w-[6px] touch-none rounded-full bg-[#0f1a30]/60 opacity-0 ring-1 ring-white/45 transition-opacity duration-300 data-[on]:opacity-100 hover:opacity-100 hover:bg-[#0f1a30]/80"
      />
    </div>
  )
}
