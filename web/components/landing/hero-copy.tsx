import { ArrowDown, ArrowRight } from "lucide-react"
import Link from "next/link"
import { Fragment } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import "./hero-marks.css"

const V = process.env.NEXT_PUBLIC_HERO ?? "1"

// Rough felt-tip stroke, stretched to the word. Ends are uneven, edges are roughened by a small displacement.
const MARKER = "M2.5 11 C10 7 24 9.5 44 8 C66 6.5 84 9.5 97.5 7.5 C99.5 14 96 21 98 29 C99 33 97 36 95 37 C78 35 60 38 40 36 C24 34.5 10 37 4 35.5 C1 28 4.5 20 2.5 11 Z"
// One loose loop with an overshoot, ending where it starts.
const RING = "M0.3 0.5 C0.1 0.15 0.45 0.02 0.75 0.06 C0.96 0.1 1.01 0.45 0.96 0.7 C0.9 0.95 0.6 1.02 0.35 0.98 C0.08 0.94 -0.02 0.65 0.04 0.35 C0.1 0.1 0.4 0.0 0.62 0.02"
const OLD: Record<string, string> = { owner: "nobody", "end date": "someday" }

/** A key word set apart. The look depends on NEXT_PUBLIC_HERO at build time. */
function Marked({ children, delay }: { children: string; delay: number }) {
  const style = { "--hm-d": `${delay}ms` } as React.CSSProperties
  if (V === "2") return (
    <span className="hm hm2" style={style}>
      <svg aria-hidden className="hm-art" viewBox="0 0 1 1" preserveAspectRatio="none"><path d={RING} /></svg>
      {children}
    </span>
  )
  if (V === "3") return <span className="hm hm3" style={style}>{children}</span>
  if (V === "4") return (
    <span className="hm hm4" style={style}>
      <span aria-hidden className="hm-old">{OLD[children]}</span>
      <span className="hm-new">{children}</span>
    </span>
  )
  return (
    <span className="hm hm1" style={style}>
      <svg aria-hidden className="hm-art" viewBox="0 0 100 44" preserveAspectRatio="none">
        <defs><filter id="hm-rough" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.09 0.5" numOctaves="2" seed="4" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" /></filter></defs>
        <path d={MARKER} fill="#774800" filter="url(#hm-rough)" />
      </svg>
      {children}
    </span>
  )
}

const TITLE = [
  "Every", "new", "API", "key", "gets", "an", { m: "owner", delay: 800 }, "and", "an", { m: "end date", delay: 1100 },
] as const

/** On the painting the button is light. */
function OpenApp({ className }: { className?: string }) {
  return (
    <Button asChild size="lg" variant="outline" className={cn("border-white h-11 gap-2 rounded-[7px] px-5 text-[15px] group", className)}>
      <Link href="/home">Open the app<ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.75} /></Link>
    </Button>
  )
}

export function HeroCopy() {
  const side = (
    <>
      <p className="hl-sub enter [animation-delay:520ms]">Say what you need. You see what the key could do, who decides and by when.</p>
      <div className="hl-cta enter [animation-delay:620ms]">
        <OpenApp />
        <a href="#walkthrough" className="group motion-state inline-flex items-center gap-1.5 text-[15.5px] text-white underline-offset-4 hover:underline">
          See how a request moves<ArrowDown className="size-4 transition-transform duration-200 group-hover:translate-y-0.5" strokeWidth={1.75} />
        </a>
      </div>
      <p className="hl-note enter [animation-delay:700ms]">This is a prototype. The data is made up and stays in your browser.</p>
    </>
  )
  return (
    <div className={`hl hl${V}`}>
      <h1 className="hl-title font-display font-normal">
        {TITLE.map((t, i) => (
          <Fragment key={i}>
            <span className="word" style={{ animationDelay: `${120 + i * 45}ms` }}>
              {typeof t === "string" ? t : <Marked delay={t.delay}>{t.m}</Marked>}
            </span>
            {i < TITLE.length - 1 ? " " : "."}
          </Fragment>
        ))}
      </h1>
      {V === "3" ? <div className="hl-side">{side}</div> : side}
    </div>
  )
}
