import { ArrowDown, ArrowRight } from "lucide-react"
import Link from "next/link"
import { Fragment } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** A word set apart like a selection: a green band is wiped in behind it, once, left to right. */
function Marked({ children, delay }: { children: React.ReactNode; delay: number }) {
  return (
    <span className="relative isolate whitespace-nowrap text-[color-mix(in_oklch,var(--approve)_16%,white)]">
      <span aria-hidden className="absolute -inset-x-[0.1em] inset-y-[0.04em] -z-10 origin-left rounded-[0.1em] bg-[#0e3a27]/92 ring-[#7fe0b0]/30 ring-1 ring-inset" style={{ animation: "draw 620ms var(--ease) backwards", animationDelay: `${delay}ms` }} />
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
  return (
    <>
          <h1 className="text-white max-w-[15em] text-balance font-display text-[clamp(34px,5.6vw,64px)] font-normal leading-[1.06] tracking-[-0.025em]">
            {TITLE.map((t, i) => (
              <Fragment key={i}>
                <span className="word" style={{ animationDelay: `${120 + i * 45}ms` }}>
                  {typeof t === "string" ? t : <Marked delay={t.delay}>{t.m}</Marked>}
                </span>
                {i < TITLE.length - 1 ? " " : "."}
              </Fragment>
            ))}
          </h1>
          <p className="enter [animation-delay:520ms] type-read mt-5 max-w-[38em] text-pretty text-[17px] text-white/88">
            Say what you need. You see what the key could do, who decides and by when.
          </p>
          <div className="enter [animation-delay:620ms] mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <OpenApp />
            <a href="#walkthrough" className="group motion-state inline-flex items-center gap-1.5 text-[14.5px] text-white/90 underline-offset-4 hover:text-white hover:underline">
              See how a request moves<ArrowDown className="size-4 transition-transform duration-200 group-hover:translate-y-0.5" strokeWidth={1.75} />
            </a>
          </div>
          <p className="enter [animation-delay:700ms] type-meta mt-4 text-white/80">This is a prototype. The data is made up and stays in your browser.</p>
    </>
  )
}
