"use client"

import { Check, Clock, FileText, Home, Inbox, Key, KeyRound, MessageSquare, Pause, Play, Sparkles, TriangleAlert, UserCheck, X } from "lucide-react"
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"

import { cn } from "@/lib/utils"
import { BrandMark } from "@/components/brand-mark"
import { BRAND } from "@/lib/brand"

/*
 * The product picture: the Approvals screen for request R-002, drawn in code.
 * Names and words come from lib/seed.json (R-002 and the people table). The page does not load the store or the seed.
 * Story (about 6 s): pick the narrower grant, approve, security agrees, key ready. It rests on the result, then starts again until someone pauses it.
 */

type Phase = 0 | 1 | 2 | 3
type Target = "start" | "card" | "button" | "away"

const WIDE = { w: 1120, h: 690 }
const COMPACT = { w: 680, h: 760 }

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
const FADE = 8600
const LOOP = 8900
const START = { x: 300, y: 40 }
const REDUCED = "(prefers-reduced-motion: reduce)"
const subscribeMotion = (cb: () => void) => {
  const mq = window.matchMedia(REDUCED)
  mq.addEventListener("change", cb)
  return () => mq.removeEventListener("change", cb)
}

const AV = {
  LF: "sheen bg-[#e6e4fd] text-[#443a9c]",
  DO: "sheen bg-[#fdebcb] text-[#7a4a00]",
  AK: "sheen bg-[#fde2df] text-[#96302a]",
}

function Avatar({ who, size = 22, className }: { who: keyof typeof AV; size?: number; className?: string }) {
  return (
    <span className={cn("inline-grid flex-none place-items-center rounded-full font-semibold", AV[who], className)} style={{ width: size, height: size, fontSize: size * 0.4 }}>
      {who}
    </span>
  )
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

function Step({ name, sub, state, who, last }: { name: string; sub: string; state: "done" | "active" | "todo"; who?: keyof typeof AV; last?: boolean }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-2">
        {state === "done" && !who ? (
          <span className="grid size-[26px] flex-none place-items-center rounded-full bg-ok-bg text-ok"><Check className="size-3.5" strokeWidth={1.75} /></span>
        ) : who ? (
          <span className={cn("flex-none rounded-full", state === "active" && "ring-2 ring-primary ring-offset-2 ring-offset-card", state === "todo" && "opacity-60")}>
            {state === "done" ? <span className="grid size-[26px] place-items-center rounded-full bg-ok-bg text-ok"><Check className="size-3.5" strokeWidth={1.75} /></span> : <Avatar who={who} size={26} />}
          </span>
        ) : (
          <span className={cn("grid size-[26px] flex-none place-items-center rounded-full", state === "done" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
            <KeyRound className="size-3.5" strokeWidth={1.75} />
          </span>
        )}
        {!last && <span className={cn("mr-2 h-[1.5px] flex-1 transition-colors duration-300", state === "done" ? "bg-primary" : "bg-border")} />}
      </div>
      <div className={cn("mt-1.5 text-[14px] type-strong", state === "todo" && "text-muted-foreground")}>{name}</div>
      <div className="text-[12.5px] text-muted-foreground">{sub}</div>
    </div>
  )
}

function Grant({ innerRef, selected, tag, title, rows, code, good }: { innerRef?: React.Ref<HTMLDivElement>; selected?: boolean; tag: string; title: string; rows: [boolean | "risk", string][]; code: string; good: boolean }) {
  return (
    <div ref={innerRef} className={cn("rounded-[11px] border bg-card px-4 py-[15px] shadow-[0_1px_2px_rgba(28,27,24,0.04)] transition-[border-color,box-shadow] duration-200", selected && "border-primary shadow-[0_0_0_1px_var(--primary),0_2px_6px_rgba(13,84,70,0.1)]")}>
      <div className="mb-2.5 flex items-center justify-between">
        <span className={cn("rounded-full px-2.5 py-1 text-[12px] type-strong", good ? "bg-ok-bg text-ok" : "bg-muted text-muted-foreground")}>{tag}</span>
        <span className={cn("size-[17px] rounded-full border-[1.5px] border-input transition-[border-width,border-color] duration-200", selected && "border-[5px] border-primary")} />
      </div>
      <h3 className="mb-3 font-display text-[21px] leading-tight tracking-[-0.01em]">{title}</h3>
      <ul className="grid gap-2 text-[14px]">
        {rows.map(([ok, text]) => (
          <li key={text} className={cn("flex items-start gap-2", good && !ok && "text-muted-foreground")}>
            {ok === "risk" ? <TriangleAlert className="mt-0.5 size-4 flex-none text-no" strokeWidth={1.75} /> : good ? (ok ? <Check className="mt-0.5 size-4 flex-none text-yes" strokeWidth={1.75} /> : <X className="mt-0.5 size-4 flex-none text-no" strokeWidth={1.75} />) : <TriangleAlert className="mt-0.5 size-4 flex-none text-no" strokeWidth={1.75} />}
            {text}
            {ok === "risk" && <span className="type-tag ml-1 self-center rounded-full bg-t3-bg px-2 py-1 text-t3">high risk</span>}
          </li>
        ))}
      </ul>
      <div className="mt-3.5 border-t pt-3"><code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12px]">{code}</code></div>
    </div>
  )
}

function Detail({ phase, cardRef, buttonRef }: { phase: Phase; cardRef: React.Ref<HTMLDivElement>; buttonRef: React.Ref<HTMLSpanElement> }) {
  const chosen = phase >= 1
  return (
    <div className="relative flex h-full min-w-0 flex-col bg-card">
      <div className="flex-1 overflow-hidden px-6 pt-6">
        <div className="flex items-start gap-3.5">
          <span className="grid size-[50px] flex-none place-items-center rounded-[10px] border bg-white shadow-[0_1px_1px_rgba(28,27,24,0.04)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/landing/github.svg" alt="" width={26} height={26} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[27px] leading-[1.15] tracking-[-0.015em]">Lucas wants admin on the GitHub org</h3>
            <div className="mt-1.5 flex items-center gap-2 text-[13.5px] text-muted-foreground"><Avatar who="LF" size={20} />Lucas Ferreira, Product Engineering<span aria-hidden>·</span>R-002</div>
          </div>
          <span className="flex flex-none items-center gap-1.5 rounded-full bg-t3-bg px-2.5 py-1 text-[12.5px] type-strong text-t3"><span className="size-1.5 rounded-full bg-t3" />Tier 3</span>
        </div>

        <div className="mt-4 flex gap-3 rounded-[11px] border bg-paper px-4 py-3">
          <FileText className="mt-0.5 size-4 flex-none text-muted-foreground" strokeWidth={1.75} />
          <div>
            <div className="text-[14.5px] type-strong">Move 6 repos from the legacy org into the main org</div>
            <div className="text-[13.5px] text-muted-foreground">For 14 days. Fallback owner: Pooja Sharma.</div>
          </div>
        </div>

        <div className="mt-5 flex gap-1">
          <Step name="Asked" sub="Today, 09:00" state="done" />
          <Step name="You decide" sub={phase >= 2 ? "Daniel Okafor" : "By Tue 09:00"} state={phase >= 2 ? "done" : "active"} who="DO" />
          <Step name="Security" sub="Aisha Khan" state={phase >= 3 ? "done" : phase === 2 ? "active" : "todo"} who="AK" />
          <Step name="Key ready" sub="Ends after 14 days" state={phase >= 3 ? "done" : "todo"} last />
        </div>

        <div className="mb-2.5 mt-5 text-[14.5px] type-strong">Choose what the key can do</div>
        <div className="grid grid-cols-2 gap-3.5">
          <Grant innerRef={cardRef} selected={chosen} good tag="Suggested" title="Admin on 6 repos, for 14 days" rows={[[true, "Change settings and permissions on the 6 named repos"], [true, "Create repos in the main org"], ["risk", "Delete the 6 named repos"], [false, "Manage members, change org settings, or touch any other repo"]]} code="repo admin, 6 repos" />
          <Grant good={false} tag="As asked" title="Admin on the whole org" rows={[[false, "Manage every member"], [false, "Change org settings and billing"], [false, "Read, change and delete every repo"]]} code="admin:org" />
        </div>
        <div className="mt-3 flex items-center gap-2 text-[13.5px] text-muted-foreground"><Sparkles className="size-4" strokeWidth={1.75} />Org admin is not needed to move 6 repos.</div>
      </div>

      <div className="flex h-[66px] flex-none items-center justify-between gap-4 border-t bg-card px-6 text-[13.5px] text-muted-foreground">
        {phase === 3 ? (
          <span className="flex items-center gap-2 text-foreground type-strong"><span className="grid size-5 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-3" strokeWidth={2.25} /></span>Key ready. Lucas sees it now.</span>
        ) : phase === 2 ? (
          <span className="flex items-center gap-2"><Clock className="size-4" strokeWidth={1.75} />Sent to Aisha Khan for the second decision.</span>
        ) : (
          <>
            <span className="min-w-0">Security decides after you.</span>
            <span className="flex flex-none items-center gap-2">
              <span className="inline-flex h-[34px] items-center gap-1.5 rounded-[7px] border bg-card px-3.5 text-[14px] type-strong text-destructive"><X className="size-4" strokeWidth={1.75} />Decline</span>
              <span ref={buttonRef} className={cn("inline-flex h-[34px] items-center gap-1.5 rounded-[7px] border border-approve bg-linear-to-b from-approve-hi to-approve px-3.5 text-[14px] type-strong text-white shadow-primary transition-opacity duration-200", !chosen && "opacity-50")}>
                <Check className="size-4" strokeWidth={1.75} />{chosen ? "Approve narrower" : "Approve"}
              </span>
            </span>
          </>
        )}
      </div>
    </div>
  )
}

function Sidebar() {
  const nav = [[Home, "Home"], [MessageSquare, "Chat"], [Inbox, "Approvals"], [Key, "Keys"], [UserCheck, "Claims"]] as const
  return (
    <div className="flex h-full w-[190px] flex-none flex-col bg-paper px-3 py-3.5">
      <div className="mb-4 flex items-center gap-2 px-1.5 pt-1 type-wordmark"><span className="grid size-[26px] place-items-center rounded-[7px] night"><BrandMark className="size-4" /></span>{BRAND}</div>
      {nav.map(([Icon, name]) => (
        <div key={name} className={cn("mb-0.5 flex h-[34px] items-center gap-2.5 rounded-[7px] px-2.5 text-[14px] text-muted-foreground", name === "Approvals" && "bg-card text-foreground type-strong shadow-[0_0_0_1px_var(--border),0_1px_2px_rgba(28,27,24,0.05)]")}>
          <Icon className={cn("size-4", name === "Approvals" && "text-primary")} strokeWidth={1.75} />{name}
        </div>
      ))}
      <div className="mt-auto flex items-center gap-2.5 rounded-[10px] border bg-card p-2.5 shadow-[0_1px_2px_rgba(28,27,24,0.04)]">
        <Avatar who="DO" size={30} />
        <div className="min-w-0 text-[13px] leading-tight"><div className="type-strong">Daniel Okafor</div><div className="text-muted-foreground">Approver</div></div>
      </div>
    </div>
  )
}

function ListPane({ phase }: { phase: Phase }) {
  return (
    <div className="h-full w-[262px] flex-none border-x bg-paper px-3.5 py-5">
      <div className="mb-3 px-1 font-display text-[26px] tracking-[-0.015em]">Approvals</div>
      <div className="mb-3 flex gap-0.5 rounded-lg bg-muted p-[3px] text-[13px] text-muted-foreground">
        <span className="flex-1 rounded-md bg-card px-2 py-1 text-center text-foreground type-strong shadow-[0_1px_2px_rgba(28,27,24,0.1)]">For you</span>
        <span className="flex-1 px-2 py-1 text-center">Waiting</span>
        <span className="flex-1 px-2 py-1 text-center">Decided</span>
      </div>
      <div className="rounded-[11px] bg-selected p-3">
        <div className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className="grid size-8 flex-none place-items-center rounded-lg border bg-white"><img src="/landing/github.svg" alt="" width={18} height={18} /></span>
          <div className="min-w-0 text-[14px] type-strong">Admin on the org</div>
        </div>
        <div className="mt-2 flex items-center justify-between text-[12.5px] text-muted-foreground">
          <span className="flex items-center gap-1.5"><Avatar who="LF" size={18} />Lucas Ferreira</span>
          <span>{phase >= 2 ? "Decided" : "Needs you"}</span>
        </div>
      </div>
    </div>
  )
}

export function ProductPicture() {
  const wrap = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLSpanElement>(null)
  const [wide, setWide] = useState(true)
  const [scale, setScale] = useState(0)
  const [phase, setPhase] = useState<Phase>(0)
  const [cursor, setCursor] = useState(START)
  const [cursorOn, setCursorOn] = useState(true)
  const [pressed, setPressed] = useState(false)
  const still = useSyncExternalStore(subscribeMotion, () => window.matchMedia(REDUCED).matches, () => false)
  const [visible, setVisible] = useState(false)
  const [run, setRun] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [fading, setFading] = useState(false)
  const clock = useRef({ elapsed: 0, startedAt: 0, timers: [] as number[] })
  const size = wide ? WIDE : COMPACT
  const shown: Phase = still ? 3 : phase

  // Fit the fixed-size drawing to the width of its box. The box keeps its aspect ratio, so nothing shifts.
  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const mq = window.matchMedia("(min-width: 640px)")
    const fit = () => {
      setWide(mq.matches)
      setScale(el.clientWidth / (mq.matches ? WIDE.w : COMPACT.w))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    mq.addEventListener("change", fit)
    return () => { ro.disconnect(); mq.removeEventListener("change", fit) }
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
    const el = t === "card" ? card.current : t === "button" ? button.current : null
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
    at(FADE, () => { setFading(true); setCursor(START) })
    at(LOOP, () => {
      c.elapsed = -1
      setPhase(0)
      setCursorOn(true)
      setFading(false)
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
        className={cn("relative w-full overflow-hidden rounded-[12px] border bg-card shadow-[0_1px_3px_rgba(28,27,24,0.06),0_18px_50px_-18px_rgba(28,27,24,0.22)]", wide ? "aspect-[1120/690]" : "aspect-[680/760]")}
      >
        <div
          ref={stage}
          aria-hidden
          className="absolute left-0 top-0 flex origin-top-left select-none transition-opacity duration-300"
          style={{ width: size.w, height: size.h, transform: `scale(${scale || 1})`, opacity: !scale || (fading && playing) ? 0 : 1 }}
        >
          {wide && <Sidebar />}
          {wide && <ListPane phase={shown} />}
          <div className="min-w-0 flex-1"><Detail phase={shown} cardRef={card} buttonRef={button} /></div>
          {!still && <div className={cn("transition-opacity duration-500", cursorOn ? "opacity-100" : "opacity-0")}><Cursor x={cursor.x} y={cursor.y} pressed={pressed} /></div>}
        </div>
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
