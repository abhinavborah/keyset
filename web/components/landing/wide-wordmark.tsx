"use client"
import { useLayoutEffect, useRef, useState } from "react"

import { BRAND } from "@/lib/brand"

const SHOW = 0.58 // share of the letter height shown, from the top; the page edge cuts the rest
const SIDE = 0.0435 // the lines run this far past the letters on each side
const HAIR = { vectorEffect: "non-scaling-stroke" as const, strokeWidth: 1 } // put on every line: it does not pass down from a group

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
  const x0 = m.x - pad, w = m.w + 2 * pad, h = m.h * SHOW
  const step = m.cap / 10
  const cols = Array.from({ length: Math.ceil(w / step) + 1 }, (_, i) => m.x + Math.floor((x0 - m.x) / step) * step + i * step)
  const rows = Array.from({ length: Math.ceil(h / step) + 1 }, (_, i) => m.y + i * step)
  const word = <text x="0" y="0" className="type-wordmark" style={{ fontSize: 100, letterSpacing: 0 }}>{BRAND}</text>
  return (
    <svg aria-hidden viewBox={`${x0} ${m.y} ${w} ${h}`} className="block w-full">
      <defs>
        <linearGradient id="side" gradientUnits="userSpaceOnUse" x1={x0} x2={x0 + w}>
          <stop offset="0" stopColor="#000" /><stop offset="0.22" stopColor="#fff" /><stop offset="0.78" stopColor="#fff" /><stop offset="1" stopColor="#000" />
        </linearGradient>
        <linearGradient id="down" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={m.y} y2={m.y + h}>
          <stop offset="0" stopColor="#000" /><stop offset="0.7" stopColor="#fff" />
        </linearGradient>
        <linearGradient id="edge" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={m.y} y2={m.y + h}>
          <stop offset="0" stopColor="#fff" stopOpacity="0.8" /><stop offset="1" stopColor="#fff" stopOpacity="0.3" />
        </linearGradient>
        <mask id="fadeSide"><rect x={x0} y={m.y} width={w} height={h} fill="url(#side)" /></mask>
        <mask id="fadeDown"><rect x={x0} y={m.y} width={w} height={h} fill="url(#down)" /></mask>
        <mask id="knock"><rect x={x0} y={m.y} width={w} height={h} fill="#fff" /><g fill="#000" stroke="#000" strokeWidth="1.5">{word}</g></mask>
      </defs>
      <g mask="url(#knock)"><g mask="url(#fadeSide)"><g mask="url(#fadeDown)">
        {cols.map((x) => <line key={`c${x}`} x1={x} x2={x} y1={m.y} y2={m.y + h} stroke="#fff" strokeOpacity="0.28" {...HAIR} />)}
        {rows.map((y) => <line key={`r${y}`} x1={x0} x2={x0 + w} y1={y} y2={y} stroke="#fff" strokeOpacity="0.28" {...HAIR} />)}
      </g></g></g>
      <text ref={text} x="0" y="0" className="type-wordmark" style={{ fontSize: 100, letterSpacing: 0 }} fill="none" stroke="url(#edge)" {...HAIR}>{BRAND}</text>
    </svg>
  )
}
