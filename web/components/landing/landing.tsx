import { ArrowDown, ArrowRight } from "lucide-react"
import Link from "next/link"
import { Fragment } from "react"

import { Painting } from "@/components/art/painting"
import { KeyIdentity } from "@/components/domain/key-identity"
import { StepperView } from "@/components/domain/stepper"
import { Button } from "@/components/ui/button"
import { reduce } from "@/lib/core/reducer.ts"
import { presets, seedState } from "@/lib/core/state.ts"
import { cn } from "@/lib/utils"

import { ProductPicture } from "./product-picture"
import { SiteFooter } from "./site-footer"
import { SiteHeader } from "./site-header"
import { SmoothScroll } from "./smooth-scroll"

// The landing page builds its examples from the same seed and rules as the app, once, when the site is built.
// The painting is placed so that it ends in calm water, above the figures. The painting, its dark overlay and the grain then fade into the page colour together over a short stretch. Mask stops follow an eased curve, so there is no visible band.
const FADE = 48
// Row 1090 of the 2000 x 1323 painting meets the lower edge of the hero. The picture is at least 1670 px wide, so it also covers the 110 px of scroll motion.
const PAINT_W = "max(100vw, 1670px)"
const FADE_MASK = `linear-gradient(to bottom, #000 calc(100% - ${FADE}px), ${[0.082, 0.19, 0.33, 0.5, 0.67, 0.81, 0.918].map((a, i) => `rgb(0 0 0 / ${(1 - a).toFixed(3)}) calc(100% - ${Math.round(FADE * (1 - (i + 1) / 8))}px)`).join(", ")}, transparent)`
const HEADLINE = "Every new API key gets an owner and an end date."
const start = seedState()
const KEYS_TOTAL = start.keys.length
const NO_OWNER_OR_PURPOSE = start.keys.filter((k) => !k.owner || !k.purpose).length // the same count as the Keys page
const LUCAS = "Lucas Ferreira"
const R002 = reduce({ ...start, viewer: LUCAS }, { type: "submit", draft: presets.find((x) => x.id === "R-002")!.draft }).requests[0]
// The three keys that something depends on and nobody owns.
const AT_RISK = ["K-020", "K-024", "K-027"].map((id) => start.keys.find((k) => k.id === id)!)

/** On the painting the button is light. */
function OpenApp({ className }: { className?: string }) {
  return (
    <Button asChild size="lg" variant="outline" className={cn("border-white h-11 gap-2 rounded-[7px] px-5 text-[15px] group", className)}>
      <Link href="/home">Open the app<ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={1.75} /></Link>
    </Button>
  )
}

export function Landing() {
  return (
    <div id="top" className="relative isolate min-h-svh bg-background">
      <div aria-hidden style={{ maskImage: FADE_MASK, WebkitMaskImage: FADE_MASK }} className="absolute inset-x-0 top-0 -z-10 h-[780px] overflow-hidden sm:h-[800px]">
        <div className="absolute left-1/2 -translate-x-1/2" style={{ width: PAINT_W, aspectRatio: "2000 / 1323", bottom: `calc(-0.1165 * ${PAINT_W})` }}>
          <Painting name="seaport" living eager className="sink size-full" />
        </div>
        <div className="absolute inset-0 bg-[#0f1a30]/56 sm:hidden" />
        <div className="absolute inset-0 bg-[linear-gradient(100deg,#0f1a30cc_0%,#0f1a30b8_34%,#0f1a3040_64%,#0f1a3000_80%),linear-gradient(180deg,#0f1a3059_0%,#0f1a3000_30%)]" />
        <div className="film absolute inset-0" />
      </div>
      <SmoothScroll />
      <SiteHeader />

      <main>
        <section className="mx-auto max-w-[1200px] px-5 pb-14 pt-[108px] sm:px-8 sm:pt-[132px]">
          <h1 className="text-white max-w-[15em] text-balance font-display text-[clamp(34px,5.6vw,64px)] font-normal leading-[1.06] tracking-[-0.025em]">
            {HEADLINE.split(" ").map((w, i) => <Fragment key={i}><span className="word" style={{ animationDelay: `${120 + i * 45}ms` }}>{w}</span>{" "}</Fragment>)}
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

          <div className="enter [animation-delay:780ms] mt-12 sm:mt-36"><ProductPicture /></div>
        </section>

        <section id="walkthrough" className="mx-auto grid max-w-[1200px] items-center gap-x-16 gap-y-8 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1fr_1.35fr]">
          <div className="reveal min-w-0">
            <h2 className="max-w-[16em] text-balance font-display text-[clamp(26px,3.2vw,36px)] leading-[1.12] tracking-[-0.02em]">Every request names who answers, and by when</h2>
            <p className="type-read mt-3 max-w-[32em] text-muted-foreground">
              Lucas asked for admin on the whole GitHub org. The risk is high, so two people decide. If Daniel Okafor does not answer in time, the request moves to the next person.
            </p>
          </div>
          <div className="reveal lift min-w-0 rounded-xl border bg-card p-5 shadow-card sm:p-7">
            <StepperView request={R002} viewer={LUCAS} now={start.now} />
          </div>
        </section>

        <section id="old-keys" className="mx-auto grid max-w-[1200px] items-center gap-x-16 gap-y-8 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-[1.35fr_1fr]">
          <div className="reveal min-w-0 lg:order-last">
            <h2 className="max-w-[16em] text-balance font-display text-[clamp(26px,3.2vw,36px)] leading-[1.12] tracking-[-0.02em]">{NO_OWNER_OR_PURPOSE} of {KEYS_TOTAL} old keys have no owner or no purpose</h2>
            <p className="type-read mt-3 max-w-[32em] text-muted-foreground">
              Three of them keep something running. Each one is sent to the person who made it, or to a tool admin if they left.
            </p>
          </div>
          <div className="reveal min-w-0">
            <ul className="min-w-0 divide-y rounded-xl border bg-card px-5 py-1 shadow-card">
              {AT_RISK.map((k) => (
                <li key={k.id} className="list-none py-3.5">
                  <KeyIdentity keyRecord={k} />
                  <p className="type-meta mt-1.5 pl-11 text-muted-foreground [overflow-wrap:anywhere]">No owner. {k.createdBy} left. {k.dependsOn}.</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="key-record" className="mx-auto max-w-[1200px] px-5 pt-14 pb-20 sm:px-8 sm:pt-20">
          <figure className="reveal">
            <Painting name="keys" y={0.86} motion="settle" alt="Perugino, Delivery of the Keys. In an open square, one man gives a key to another while a crowd looks on." className="aspect-[4/3] rounded-xl sm:aspect-[21/9]" />
            <figcaption className="mt-5 grid gap-x-16 gap-y-2 lg:grid-cols-2">
              <h2 className="max-w-[16em] text-balance font-display text-[clamp(26px,3.2vw,36px)] leading-[1.12] tracking-[-0.02em]">One key, one giver, one receiver, and everyone can see it</h2>
              <p className="type-read max-w-[32em] self-end text-muted-foreground">Each key record shows who asked, who said yes, what the key can do and when it ends.</p>
            </figcaption>
          </figure>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
