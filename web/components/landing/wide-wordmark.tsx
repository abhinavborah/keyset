"use client"
import { useLayoutEffect, useRef, useState } from "react"

import { BRAND } from "@/lib/brand"

/** The name from edge to edge. The box is measured from the drawn letters, so any name fits. */
export function WideWordmark() {
  const text = useRef<SVGTextElement>(null)
  const [box, setBox] = useState(`0 -76 ${BRAND.length * 46} 104`)
  useLayoutEffect(() => {
    let on = true
    const fit = () => {
      const pen = document.createElement("canvas").getContext("2d")
      if (!on || !text.current || !pen) return
      const css = getComputedStyle(text.current)
      pen.font = `${css.fontWeight} 100px ${css.fontFamily}`
      const m = pen.measureText(BRAND)
      setBox(`${-m.actualBoundingBoxLeft} ${-m.actualBoundingBoxAscent - 1} ${m.actualBoundingBoxLeft + m.actualBoundingBoxRight} ${m.actualBoundingBoxAscent + m.actualBoundingBoxDescent + 2}`)
    }
    fit()
    document.fonts.ready.then(fit)
    return () => { on = false }
  }, [])
  return (
    <svg aria-hidden viewBox={box} className="block w-full">
      <text ref={text} x="0" y="0" className="type-wordmark" style={{ fontSize: 100, letterSpacing: 0 }} fill="currentColor">{BRAND}</text>
    </svg>
  )
}
