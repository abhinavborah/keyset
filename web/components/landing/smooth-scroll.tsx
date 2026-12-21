"use client"
import Lenis from "lenis"
import "lenis/dist/lenis.css"
import { useEffect } from "react"

/** Smooth scroll for the landing page only. Lenis turns the smoothing off when the system asks for less motion. */
export function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({ autoRaf: true, lerp: 0.11, anchors: { offset: -84 } })
    return () => lenis.destroy()
  }, [])
  return null
}
