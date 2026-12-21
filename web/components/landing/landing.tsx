import { ArrowDown, ArrowRight, KeyRound } from "lucide-react"
import Image from "next/image"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { ProductPicture } from "./product-picture"

// The landing page does not load the store or the seed. These numbers are copied from lib/seed.json (stats, as of 2026-12-21).
const KEYS_TOTAL = 32 // stats.keys_total
const NO_OWNER = ["K-003", "K-004", "K-007", "K-008", "K-010", "K-012", "K-014", "K-017", "K-020", "K-021", "K-023", "K-024", "K-026", "K-027", "K-032"] // table_a rows with an empty owner: 15
const CREATOR_LEFT = 10 // stats.creator_left.count
const UNUSED_180 = 6 // stats.unused_over_180d.count
const DEPENDED_NO_OWNER = 3 // stats.depends_no_owner.count

const LEVELS = [
  { name: "Tier 1", tone: "bg-t1-bg text-t1", title: "Approved at once", body: "Low risk. The key is ready in minutes and the log keeps a record.", who: 0, example: "Read sales numbers in Salesforce" },
  { name: "Tier 2", tone: "bg-t2-bg text-t2", title: "One person decides", body: "The tool admin decides, or the owner of a key that already does the job.", who: 1, example: "Post to #deploys in Slack" },
  { name: "Tier 3", tone: "bg-t3-bg text-t3", title: "Two people decide", body: "The tool admin, then a security person. The first can give a narrower grant.", who: 2, example: "Admin on the whole GitHub org" },
  { name: "Emergency", tone: "bg-em-bg text-em", title: "Live for 4 hours", body: "Production is down. The key works now. Security reviews it the next working day.", who: 0, example: "Production is down, in Stripe" },
]

function OpenApp({ className }: { className?: string }) {
  return (
    <Button asChild size="lg" className={cn("h-11 gap-2 rounded-[7px] px-5 text-[15px]", className)}>
      <Link href="/home">Open the app<ArrowRight className="size-4" strokeWidth={1.75} /></Link>
    </Button>
  )
}

export function Landing() {
  return (
    <div className="min-h-svh bg-background">
      <header className="mx-auto flex max-w-[1200px] items-center px-5 py-5 sm:px-8">
        <span className="flex items-center gap-2.5 type-wordmark">
          <span className="grid size-[28px] place-items-center rounded-[7px] bg-primary text-primary-foreground"><KeyRound className="size-4" strokeWidth={1.75} /></span>
          Key requests
        </span>
      </header>

      <main>
        <section className="mx-auto max-w-[1200px] px-5 pb-14 pt-8 sm:px-8 sm:pt-12">
          <h1 className="text-balance font-display text-[clamp(34px,5.6vw,64px)] font-normal leading-[1.06] tracking-[-0.025em]">
            A named person decides.<br />Every key ends or has an owner.
          </h1>
          <p className="type-read mt-5 max-w-[34em] text-[17px] text-muted-foreground">
            Ask for an API key, see what it could do, and know who decides and by when.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <OpenApp />
            <a href="#walkthrough" className="motion-state inline-flex items-center gap-1.5 text-[14.5px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              See how a request moves<ArrowDown className="size-4" strokeWidth={1.75} />
            </a>
          </div>
          <p className="type-meta mt-4 text-muted-foreground">This is a prototype. The data is made up and stays in your browser.</p>

          <div className="mt-10 sm:mt-12"><ProductPicture /></div>
        </section>

        <section id="walkthrough" className="mx-auto grid max-w-[1200px] scroll-mt-6 gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div className="lg:sticky lg:top-10 lg:self-start">
            <h2 className="max-w-[12em] text-balance font-display text-[clamp(28px,3.6vw,40px)] leading-[1.1] tracking-[-0.02em]">The risk sets who decides</h2>
            <p className="type-read mt-4 max-w-[28em] text-muted-foreground">The requester never picks a risk level. The app reads what the key could do and sets it. Four levels exist.</p>
          </div>
          <ol className="m-0 list-none border-t p-0">
            {LEVELS.map((l) => (
              <li key={l.name} className="grid gap-x-6 gap-y-2 border-b py-6 sm:grid-cols-[112px_minmax(0,1fr)]">
                <div><span className={cn("type-tag inline-block rounded-full px-2.5 py-1.5", l.tone)}>{l.name}</span></div>
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="font-display text-[23px] leading-tight tracking-[-0.012em]">{l.title}</h3>
                    <span className="flex flex-none items-center gap-1" aria-hidden>
                      {Array.from({ length: Math.max(l.who, 1) }, (_, i) => <span key={i} className={cn("size-2.5 rounded-full", l.who ? "bg-foreground" : "border border-foreground")} />)}
                    </span>
                  </div>
                  <p className="type-read mt-1.5 max-w-[34em] text-muted-foreground">{l.body}</p>
                  <p className="type-meta mt-2 text-muted-foreground">In the app: {l.example}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="border-y bg-paper">
          <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
            <div>
              <div className="font-display whitespace-nowrap text-[clamp(64px,8.5vw,112px)] leading-[0.95] tracking-[-0.035em]">{NO_OWNER.length} of {KEYS_TOTAL}</div>
              <h2 className="mt-3 max-w-[14em] text-balance font-display text-[clamp(24px,3vw,32px)] leading-[1.15] tracking-[-0.015em]">old keys have no owner</h2>
              <p className="type-read mt-4 max-w-[30em] text-muted-foreground">
                The app lists them as claims. The person who made the key, or a tool admin, turns each one off, keeps it, or says it is not theirs.
              </p>
            </div>
            <div>
              <div role="img" aria-label={`${KEYS_TOTAL} keys. ${NO_OWNER.length} have no owner.`} className="grid grid-cols-8 gap-2">
                {Array.from({ length: KEYS_TOTAL }, (_, i) => {
                  const id = `K-${String(i + 1).padStart(3, "0")}`
                  const orphan = NO_OWNER.includes(id)
                  return <span key={id} className={cn("grid aspect-square place-items-center rounded-[8px] border", orphan ? "border-transparent bg-t3-bg text-t3" : "bg-card text-muted-foreground")}><KeyRound className="size-[45%]" strokeWidth={1.5} /></span>
                })}
              </div>
              <div className="type-meta mt-3 flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-t3-bg ring-1 ring-t3/30" />No owner</span>
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] border bg-card" />Has an owner</span>
              </div>
              <ul className="type-read mt-6 grid gap-2 p-0 text-[15px]">
                <li className="list-none"><span className="type-strong">{CREATOR_LEFT}</span> were made by someone who left the company.</li>
                <li className="list-none"><span className="type-strong">{UNUSED_180}</span> were not used for over 180 days.</li>
                <li className="list-none"><span className="type-strong">{DEPENDED_NO_OWNER}</span> have no owner and something depends on them.</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto flex max-w-[1200px] flex-col items-start gap-8 px-5 py-20 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div>
            <h2 className="max-w-[14em] text-balance font-display text-[clamp(28px,3.6vw,40px)] leading-[1.1] tracking-[-0.02em]">Four requests are ready to try</h2>
            <p className="type-read mt-3 max-w-[30em] text-muted-foreground">Pick a person, make a request, and decide it as the approver.</p>
            <div className="mt-6"><OpenApp /></div>
          </div>
          <Image src="/landing/antique-key.png" alt="" width={320} height={320} className="size-[160px] flex-none sm:size-[200px]" />
        </section>
      </main>

      <footer className="mx-auto max-w-[1200px] border-t px-5 py-6 text-[13px] text-muted-foreground sm:px-8">
        Illustrations: <a href="https://www.thiings.co" className="underline underline-offset-4 hover:text-foreground">thiings.co</a>
      </footer>
    </div>
  )
}
