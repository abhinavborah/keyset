import { ArrowDown, ArrowRight, KeyRound } from "lucide-react"
import Link from "next/link"

import { Painting } from "@/components/art/painting"
import { KeyIdentity } from "@/components/domain/key-identity"
import { StepperView } from "@/components/domain/stepper"
import { Button } from "@/components/ui/button"
import { reduce } from "@/lib/core/reducer.ts"
import { presets, seedState } from "@/lib/core/state.ts"
import { cn } from "@/lib/utils"

import { ProductPicture } from "./product-picture"

// The landing page builds its examples from the same seed and rules as the app, once, when the site is built.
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
    <Button asChild size="lg" variant="outline" className={cn("border-white h-11 gap-2 rounded-[7px] px-5 text-[15px]", className)}>
      <Link href="/home">Open the app<ArrowRight className="size-4" strokeWidth={1.75} /></Link>
    </Button>
  )
}

export function Landing() {
  return (
    <div className="relative isolate min-h-svh bg-background">
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-[780px] sm:h-[800px]">
        <Painting name="seaport" living eager y={1} className="size-full" />
        <div className="absolute inset-0 bg-[linear-gradient(100deg,#0f1a30cc_0%,#0f1a3099_34%,#0f1a3026_64%,#0f1a3000_80%),linear-gradient(180deg,#0f1a3059_0%,#0f1a3000_30%)]" />
      </div>
      <header className="text-white mx-auto flex max-w-[1200px] items-center px-5 py-5 sm:px-8">
        <span className="flex items-center gap-2.5 type-wordmark">
          <span className="grid size-[28px] place-items-center rounded-[7px] night"><KeyRound className="size-4" strokeWidth={1.75} /></span>
          Key requests
        </span>
      </header>

      <main>
        <section className="mx-auto max-w-[1200px] px-5 pb-14 pt-8 sm:px-8 sm:pt-12">
          <h1 className="text-white max-w-[15em] text-balance font-display text-[clamp(34px,5.6vw,64px)] font-normal leading-[1.06] tracking-[-0.025em]">
            Every new API key gets an owner and an end date.
          </h1>
          <p className="type-read mt-5 max-w-[38em] text-pretty text-[17px] text-white/88">
            Say what you need. You see what the key could do, who decides and by when.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <OpenApp />
            <a href="#walkthrough" className="motion-state inline-flex items-center gap-1.5 text-[14.5px] text-white/90 underline-offset-4 hover:text-white hover:underline">
              See how a request moves<ArrowDown className="size-4" strokeWidth={1.75} />
            </a>
          </div>
          <p className="type-meta mt-4 text-white/80">This is a prototype. The data is made up and stays in your browser.</p>

          <div className="mt-12 sm:mt-40"><ProductPicture /></div>
        </section>

        <section id="walkthrough" className="mx-auto grid max-w-[1200px] scroll-mt-6 gap-12 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-16">
          <div className="min-w-0">
            <h2 className="max-w-[16em] text-balance font-display text-[clamp(26px,3.2vw,36px)] leading-[1.12] tracking-[-0.02em]">Every request names who answers, and by when</h2>
            <p className="type-read mt-3 max-w-[32em] text-muted-foreground">
              Lucas asked for admin on the whole GitHub org. The risk is high, so two people decide. If Daniel Okafor does not answer in time, the request moves to the next person.
            </p>
            <div className="mt-7 rounded-xl border bg-card p-5 shadow-card">
              <StepperView request={R002} viewer={LUCAS} now={start.now} />
            </div>
          </div>
          <div className="min-w-0">
            <h2 className="max-w-[16em] text-balance font-display text-[clamp(26px,3.2vw,36px)] leading-[1.12] tracking-[-0.02em]">{NO_OWNER_OR_PURPOSE} of {KEYS_TOTAL} old keys have no owner or no purpose</h2>
            <p className="type-read mt-3 max-w-[32em] text-muted-foreground">
              Three of them keep something running. Each one is sent to the person who made it, or to a tool admin if they left.
            </p>
            <ul className="mt-7 divide-y border-y p-0">
              {AT_RISK.map((k) => (
                <li key={k.id} className="list-none py-3.5">
                  <KeyIdentity keyRecord={k} />
                  <p className="type-meta mt-1.5 pl-11 text-muted-foreground [overflow-wrap:anywhere]">No owner. {k.createdBy} left. {k.dependsOn}.</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="mx-auto max-w-[1200px] px-5 pb-20 sm:px-8">
          <figure>
            <Painting name="keys" y={0.86} alt="Perugino, Delivery of the Keys. In an open square, one man gives a key to another while a crowd looks on." className="aspect-[4/3] rounded-xl sm:aspect-[21/9]" />
            <figcaption className="mt-5 grid gap-x-16 gap-y-2 lg:grid-cols-2">
              <h2 className="max-w-[16em] text-balance font-display text-[clamp(26px,3.2vw,36px)] leading-[1.12] tracking-[-0.02em]">One key, one giver, one receiver, and everyone can see it</h2>
              <p className="type-read max-w-[32em] self-end text-muted-foreground">Each key record shows who asked, who said yes, what the key can do and when it ends.</p>
            </figcaption>
          </figure>
        </section>
      </main>

      <footer className="mx-auto max-w-[1200px] border-t px-5 py-6 text-[13px] text-muted-foreground sm:px-8">
        A prototype with made-up data. Paintings: Claude Lorrain, Perugino, Turner and Friedrich, all in the public domain. Illustrations in the app: <a href="https://www.thiings.co" className="underline underline-offset-4 hover:text-foreground">thiings.co</a>
      </footer>
    </div>
  )
}
