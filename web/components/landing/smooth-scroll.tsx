"use client"
import Lenis from "lenis"
import "lenis/dist/lenis.css"
import { useEffect } from "react"

/** Smooth scroll for the landing page only. Lenis turns the smoothing off when the system asks for less motion.
 *  Option C: the page scrolls inside the ScrollArea viewport (app/layout.tsx), not the window, so Lenis gets that viewport. */
export function SmoothScroll() {
  useEffect(() => {
    const wrapper = document.querySelector<HTMLElement>("[data-slot=scroll-area-viewport]")!
    const lenis = new Lenis({ wrapper, content: wrapper.firstElementChild as HTMLElement, autoRaf: true, lerp: 0.11, anchors: { offset: -84 } })
    return () => lenis.destroy()
  }, [])
  return null
}
