import { atText, dueAt } from "@/components/approvals/helpers"
import { Heading } from "@/components/approvals/parts"
import { shownGrant } from "@/components/approvals/title"
import { Painting } from "@/components/art/painting"
import { GrantCard } from "@/components/domain/grant-card"
import { KeyIdentity } from "@/components/domain/key-identity"
import { StepperView } from "@/components/domain/stepper"
import { problemsOf } from "@/components/keys/problems"
import { reduce } from "@/lib/core/reducer.ts"
import { presets, seedState } from "@/lib/core/state.ts"
import { dayText } from "@/lib/core/time.ts"
import type { KeyRecord } from "@/lib/types"

// Everything below the hero. Same seed and rules as the app, read once when the site is built.
// Direction "Ledger": no cards, a numbered label per section, large headings, ruled lists. One graphite band, for the old keys.
const start = seedState()
const KEYS_TOTAL = start.keys.length
const NO_OWNER_OR_PURPOSE = start.keys.filter((k) => !k.owner || !k.purpose).length // the same count as the Keys page
const LUCAS = "Lucas Ferreira"
const R002 = reduce({ ...start, viewer: LUCAS }, { type: "submit", draft: presets.find((x) => x.id === "R-002")!.draft }).requests[0]
// The three keys that something depends on and nobody owns.
const AT_RISK = ["K-020", "K-024", "K-027"].map((id) => start.keys.find((k) => k.id === id)!)
const endOf = (k: KeyRecord) => (k.expiresAt ? dayText(start.now, k.expiresAt.slice(0, 10)) : "No end date yet")
const H2 = "font-display text-balance leading-[1.08] tracking-[-0.02em]"

/** Small label above a section: a numeral and a name. */
function Label({ n, children, className }: { n: string; children: React.ReactNode; className?: string }) {
  return <p className={`type-meta mb-4 flex items-center gap-3 uppercase tracking-[0.14em] text-muted-foreground ${className ?? ""}`}><span className="font-display text-[15px] normal-case italic tracking-normal text-foreground">{n}</span>{children}</p>
}

/** A ruled row for a key: identity left, end date right, the problem under it. No box. */
function KeyRow({ k }: { k: KeyRecord }) {
  return (
    <li className="grid list-none grid-cols-[1fr_auto] items-start gap-x-6 gap-y-1 border-t border-foreground/25 py-4 last:border-b">
      <KeyIdentity keyRecord={k} />
      <span className="type-meta pt-1.5 text-muted-foreground">{endOf(k)}</span>
      <p className="type-meta col-span-2 pl-11 text-muted-foreground [overflow-wrap:anywhere]">{problemsOf(k).map((p) => p.text).join(" ")}</p>
    </li>
  )
}

const FACTS = [["Who asked", "The person who needs the key"], ["Who said yes, or the rule that did", "Named, with the time"], ["What it can do", "Listed in plain words"], ["When it ends", "Every new key has a date"]]

/** The three sections under the hero: #walkthrough, #old-keys, #key-record. */
export function Below() {
  const decider = R002.waitingOn
  return (
    <>
      <section id="walkthrough" className="mx-auto max-w-[1320px] px-5 pt-16 pb-14 sm:px-8 sm:pt-32 sm:pb-24">
        <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[5fr_7fr]">
          <div className="min-w-0">
            <Label n="I">Who decides, and by when</Label>
            <h2 className={`${H2} max-w-[11em] text-[clamp(32px,5vw,64px)]`}>Every request names who answers, and by when</h2>
            <p className="type-read mt-5 max-w-[30em] text-muted-foreground">Lucas asked for admin on the whole GitHub org. The risk is high, so two people decide. If Daniel Okafor does not answer in time, the request moves to the next person.</p>
          </div>
          <div className="min-w-0 border-y border-foreground/25 py-6 sm:py-8">
            <StepperView request={R002} viewer={LUCAS} now={start.now} />
            {decider && R002.narrower && (
              <div className="mt-8 grid gap-3 border-t border-foreground/25 pt-6">
                <Heading>{decider} decides. Answer by {atText(start.now, dueAt(R002))}.</Heading>
                <div className="grid gap-4 sm:grid-cols-2">
                  <GrantCard grant={shownGrant(R002.narrower)} label="Suggested" />
                  <GrantCard grant={shownGrant(R002.asked)} label="As asked" />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section id="old-keys" className="nightfall text-white [--foreground:#fff] [--muted-foreground:#b9bdc7]">
        <div className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 sm:py-28">
          <Label n="II">Old keys</Label>
          <div className="grid items-end gap-x-16 gap-y-10 lg:grid-cols-[5fr_7fr]">
            <div className="min-w-0">
              <p className="whitespace-nowrap font-display text-[clamp(88px,32vw,150px)] leading-[0.82] tracking-[-0.04em] lg:text-[clamp(120px,12vw,190px)]">{NO_OWNER_OR_PURPOSE}<span className="text-white/60">/{KEYS_TOTAL}</span></p>
              <h2 className={`${H2} mt-6 max-w-[14em] text-[clamp(24px,2.6vw,34px)]`}>old keys have no owner or no purpose</h2>
              <p className="type-read mt-3 max-w-[30em] text-muted-foreground">Three of them keep something running. Each one is sent to the person who made it, or to a tool admin if they left.</p>
            </div>
            <ul className="min-w-0 [--foreground:#fff]">{AT_RISK.map((k) => <KeyRow key={k.id} k={k} />)}</ul>
          </div>
        </div>
      </section>

      <section id="key-record" className="mx-auto max-w-[1320px] px-5 pt-16 pb-20 sm:px-8 sm:pt-28 sm:pb-32">
        <Label n="III">The record</Label>
        <Painting name="keys" y={0.86} motion="settle" alt="Perugino, Delivery of the Keys. In an open square, one man gives a key to another while a crowd looks on." className="aspect-[4/3] sm:aspect-[21/8]" />
        <p className="type-meta mt-3 text-muted-foreground">Plate. Pietro Perugino, Delivery of the Keys, 1481 to 1482. Public domain.</p>
        <h2 className={`${H2} mt-10 max-w-[14em] text-[clamp(30px,4vw,52px)] sm:mt-12`}>One key, one giver, one receiver, and everyone can see it</h2>
        <dl className="mt-8 grid gap-x-8 sm:mt-10 sm:grid-cols-2 lg:grid-cols-4">
          {FACTS.map(([t, d]) => (
            <div key={t} className="border-t border-foreground/25 py-4"><dt className="font-display text-[22px] leading-tight">{t}</dt><dd className="type-meta mt-1 text-muted-foreground">{d}</dd></div>
          ))}
        </dl>
      </section>
    </>
  )
}
