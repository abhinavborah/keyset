"use client"
import { useLayoutEffect, useRef, useState } from "react"

import { BRAND } from "@/lib/brand"

/**
 * The name from edge to edge, cut out of the harbour painting. As the page ends, the painting moves behind
 * the letters from blue sky to sunset. The box is measured from the drawn letters, so any name fits.
 */
export function WideWordmark() {
  const text = useRef<SVGTextElement>(null)
  const [box, setBox] = useState({ x: 0, y: -72, w: BRAND.length * 49, h: 96 })
  useLayoutEffect(() => {
    let on = true
    const fit = () => {
      const pen = document.createElement("canvas").getContext("2d")
      if (!on || !text.current || !pen) return
      const css = getComputedStyle(text.current)
      pen.font = `${css.fontWeight} 100px ${css.fontFamily}`
      const m = pen.measureText(BRAND)
      setBox({ x: -m.actualBoundingBoxLeft, y: -m.actualBoundingBoxAscent - 1, w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + 2 })
    }
    fit()
    document.fonts.ready.then(fit)
    return () => { on = false }
  }, [])
  const tall = box.w * (540 / 650)
  return (
    <div aria-hidden className="setting">
      <svg viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} className="block w-full">
        <clipPath id="name"><text ref={text} x="0" y="0" className="type-wordmark" style={{ fontSize: 100, letterSpacing: 0 }}>{BRAND}</text></clipPath>
        <g clipPath="url(#name)">
          <image href="/paintings/lorrain_sky.webp" x={box.x} y={box.y} width={box.w} height={tall} preserveAspectRatio="none" className="sets" style={{ "--rest": `${box.h - tall}px` } as React.CSSProperties} />
        </g>
      </svg>
    </div>
  )
}
