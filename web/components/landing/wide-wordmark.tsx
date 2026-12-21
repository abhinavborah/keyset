"use client"
import { useLayoutEffect, useRef, useState } from "react"

import { BRAND } from "@/lib/brand"

/** The name from edge to edge. The box is measured from the drawn letters, so any name fits. */
export function WideWordmark() {
  const text = useRef<SVGTextElement>(null)
  const [box, setBox] = useState(`0 -72 ${BRAND.length * 46} 96`)
  useLayoutEffect(() => {
    let on = true
    const fit = () => {
      const b = text.current?.getBBox()
      // The box of a font has empty space above the capitals. Cut it to the letters: 72 above the line, 24 below.
      if (on && b?.width) setBox(`${b.x} -72 ${b.width} 96`)
    }
    fit()
    document.fonts.ready.then(fit)
    return () => { on = false }
  }, [])
  return (
    <svg aria-hidden viewBox={box} className="block w-full">
      <text ref={text} x="0" y="0" fontSize="100" letterSpacing="-3.5" fill="currentColor" className="font-display">{BRAND}</text>
    </svg>
  )
}
