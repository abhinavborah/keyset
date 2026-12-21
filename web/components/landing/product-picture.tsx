"use client"

import { Pause, Play } from "lucide-react"
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"

import { cn } from "@/lib/utils"

/*
 * The product picture: the Approvals screen for request R-002, as the app draws it.
 * The frames are made on the server (picture-frame.tsx, from the real core and the real parts) and arrive here as ready markup.
 * This file only shows them one after the other, moves a cursor and keeps time, so it carries no app data and no app code of its own.
 * Story (about 6 s): Daniel approves the narrower grant, security agrees, key ready. It rests on the result, then starts again until someone pauses it.
 * The real app preselects the narrower grant, so the first click is on the button and the card is only pointed at.
 * Frames: 0 waits on Daniel, 1 waits on Aisha, 2 key ready. Each one lies over the one before, so what did not change stays still.
 */

type Phase = 0 | 1 | 2 | 3
type Target = "start" | "card" | "button" | "away"

// The height fits the longest step whole: the app scrolls there, the picture cannot. Keep the aspect class below in step.
const WIDE = { w: 1360, h: 924 }
const COMPACT = { w: 390, h: 740 }

// Time in ms from the start of the story. The cursor moves take 900 ms.
const STORY: { at: number; phase?: Phase; target?: Target }[] = [
  { at: 500, target: "card" },
  { at: 1700, phase: 1 },
  { at: 2500, target: "button" },
  { at: 3600, phase: 2 },
  { at: 4000, target: "away" },
  { at: 5200, phase: 3 },
]
const END = 5400
const FADE = 8600 // cursor goes home; the loop restart cross-fades the frames back to frame 0, so the picture is never empty
const LOOP = 8900
const START = { x: 300, y: 40 }
const REDUCED = "(prefers-reduced-motion: reduce)"
const subscribeMotion = (cb: () => void) => {
  const mq = window.matchMedia(REDUCED)
  mq.addEventListener("change", cb)
  return () => mq.removeEventListener("change", cb)
}

function Cursor({ x, y, pressed }: { x: number; y: number; pressed: boolean }) {
  return (
    <svg
      aria-hidden
      width="26"
      height="26"
      viewBox="0 0 24 24"
      className="pointer-events-none absolute left-0 top-0 z-20 drop-shadow-[0_2px_3px_rgba(28,27,24,0.35)]"
      style={{ transform: `translate(${x}px, ${y}px) scale(${pressed ? 0.88 : 1})`, transition: "transform 900ms cubic-bezier(0.45, 0.05, 0.2, 1)" }}
    >
      <path d="M5 3l14 7.5-6.2 1.9L9.6 19z" fill="#1c1b18" stroke="#fffefb" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  )
}

export function ProductPicture({ wideFrames, compactFrames }: { wideFrames: React.ReactNode[]; compactFrames: React.ReactNode[] }) {
  const wrap = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [wide, setWide] = useState(true)
  const [phase, setPhase] = useState<Phase>(0)
  const [cursor, setCursor] = useState(START)
  const [cursorOn, setCursorOn] = useState(true)
  const [pressed, setPressed] = useState(false)
  const still = useSyncExternalStore(subscribeMotion, () => window.matchMedia(REDUCED).matches, () => false)
  const [visible, setVisible] = useState(false)
  const [run, setRun] = useState(0)
  const [playing, setPlaying] = useState(true)
  const clock = useRef({ elapsed: 0, startedAt: 0, timers: [] as number[] })
  const size = wide ? WIDE : COMPACT
  // The phase says what happened: 1 is the click on the card, 2 the approval, 3 the end. The frame follows the state of the request.
  const frame = still ? 2 : Math.max(0, phase - 1)

  // The scale comes from CSS (container width), so the first paint is right with no script. Here we only learn which of the two drawings is shown.
  useLayoutEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)")
    const fit = () => setWide(mq.matches)
    fit()
    mq.addEventListener("change", fit)
    return () => mq.removeEventListener("change", fit)
  }, [])

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const point = useCallback((t: Target) => {
    const st = stage.current
    const el = t === "card" || t === "button" ? st?.querySelector<HTMLElement>(`[data-pic=${t}]`) : null
    if (!st) return null
    const s = st.getBoundingClientRect()
    const k = s.width / size.w
    if (!el) return t === "away" ? { x: size.w - 90, y: size.h - 150 } : { x: size.w * 0.5, y: 40 }
    const r = el.getBoundingClientRect()
    return { x: (r.left - s.left) / k + (t === "card" ? 70 : r.width * 0.5), y: (r.top - s.top) / k + (t === "card" ? 70 : r.height * 0.5) }
  }, [size.w, size.h])

  // Play the story in a loop while the picture is on screen. Pausing or leaving the screen keeps the place.
  useEffect(() => {
    if (still || !visible || !playing) return
    const c = clock.current
    const from = Math.max(c.elapsed, 0)
    c.elapsed = from
    c.startedAt = performance.now()
    const at = (ms: number, act: () => void) => { if (ms >= from) c.timers.push(window.setTimeout(act, ms - from)) }
    for (const ev of STORY) {
      at(ev.at, () => {
        if (ev.phase !== undefined) {
          setPhase(ev.phase)
          if (ev.phase === 1 || ev.phase === 2) { setPressed(true); window.setTimeout(() => setPressed(false), 160) }
        }
        if (ev.target) { const p = point(ev.target); if (p) setCursor(p) }
      })
    }
    at(END, () => setCursorOn(false))
    at(FADE, () => setCursor(START))
    at(LOOP, () => {
      c.elapsed = -1
      setPhase(0)
      setCursorOn(true)
      setRun((n) => n + 1)
    })
    return () => {
      c.timers.forEach(window.clearTimeout)
      c.timers = []
      if (c.elapsed !== -1) c.elapsed = from + performance.now() - c.startedAt
    }
  }, [visible, still, playing, run, point])  // run starts the next round

  return (
    <figure className="m-0">
      <div
        ref={wrap}
        role="img"
        aria-label="The Approvals screen. Lucas asked for admin on the whole GitHub org. The approver picks admin on 6 repos for 14 days, approves, security agrees and the key is ready."
        className={cn("@container relative w-full overflow-hidden rounded-[12px] border bg-card shadow-[0_1px_3px_rgba(28,27,24,0.06),0_18px_50px_-18px_rgba(28,27,24,0.22)]", "aspect-[390/740] md:aspect-[1360/924]")}
      >
        {([[true, WIDE, wideFrames, "hidden md:block"], [false, COMPACT, compactFrames, "md:hidden"]] as const).map(([isWide, sz, fr, show]) => (
          <div
            key={String(isWide)}
            ref={isWide === wide ? stage : undefined}
            aria-hidden
            inert
            className={cn("absolute left-0 top-0 origin-top-left select-none", show)}
            // tan(atan2(a, b)) is the unitless a/b, which scale() needs; 100cqw is the width of the box.
            style={{ width: sz.w, height: sz.h, transform: `scale(tan(atan2(100cqw, ${sz.w}px)))` }}
          >
            {fr.map((f, i) => (
              <div key={i} className="absolute inset-0 transition-opacity duration-[450ms]" style={{ zIndex: i, opacity: i <= frame ? 1 : 0 }}>{f}</div>
            ))}
            {!still && isWide === wide && <div className={cn("transition-opacity duration-500", cursorOn ? "opacity-100" : "opacity-0")}><Cursor x={cursor.x} y={cursor.y} pressed={pressed} /></div>}
          </div>
        ))}
      </div>
      <figcaption className="mt-3 flex items-center justify-between gap-4 text-[13px] text-muted-foreground">
        <span>Lucas asks for admin on the whole org. The approver gives a narrower grant.</span>
        {!still && (
          <button type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? "Pause the demo" : "Play the demo"} className="motion-state grid size-9 shrink-0 place-items-center rounded-full border bg-card text-foreground shadow-card hover:bg-muted max-sm:size-11">
            {playing ? <Pause aria-hidden className="size-3.5" fill="currentColor" strokeWidth={0} /> : <Play aria-hidden className="size-3.5 translate-x-px" fill="currentColor" strokeWidth={0} />}
          </button>
        )}
      </figcaption>
    </figure>
  )
}
