"use client"
import { useLayoutEffect, useRef, useState } from "react"

import { BRAND } from "@/lib/brand"

const SHOW = 0.58 // share of the letter height shown, from the top; the page edge cuts the rest
const SIDE = 0.0435 // the lines run this far past the letters on each side

/**
 * The name as a type drawing: a fine outline, with the cap height and x-height lines running to both page edges.
 * The box is measured from the drawn letters, so any name fits. All lines stay hairlines at every width.
 */
export function WideWordmark() {
  const text = useRef<SVGTextElement>(null)
  const [m, setM] = useState({ x: 0, y: -72, w: BRAND.length * 49, h: 96, cap: 72, xh: 50 })
  useLayoutEffect(() => {
    let on = true
    const fit = () => {
      const pen = document.createElement("canvas").getContext("2d")
      if (!on || !text.current || !pen) return
      const css = getComputedStyle(text.current)
      pen.font = `${css.fontWeight} 100px ${css.fontFamily}`
      const b = pen.measureText(BRAND)
      setM({
        x: -b.actualBoundingBoxLeft, y: -b.actualBoundingBoxAscent - 1,
        w: b.actualBoundingBoxLeft + b.actualBoundingBoxRight, h: b.actualBoundingBoxAscent + b.actualBoundingBoxDescent + 2,
        cap: pen.measureText("K").actualBoundingBoxAscent, xh: pen.measureText("x").actualBoundingBoxAscent,
      })
    }
    fit()
    document.fonts.ready.then(fit)
    return () => { on = false }
  }, [])
  const pad = m.w * SIDE
  const hair = { vectorEffect: "non-scaling-stroke" as const, strokeWidth: 1 }
  return (
    <svg aria-hidden viewBox={`${m.x - pad} ${m.y} ${m.w + 2 * pad} ${m.h * SHOW}`} className="block w-full">
      <g stroke="#fff" strokeOpacity="0.2" {...hair}>
        {[m.cap, m.xh].map((y) => <line key={y} x1={m.x - pad} x2={m.x + m.w + pad} y1={-y} y2={-y} />)}
      </g>
      <text ref={text} x="0" y="0" className="type-wordmark" style={{ fontSize: 100, letterSpacing: 0 }} fill="none" stroke="#fff" strokeOpacity="0.85" {...hair}>{BRAND}</text>
    </svg>
  )
}
