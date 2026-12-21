"use client"
import { useState } from "react"
import { allowed, unusedDays, UNUSED_DAYS, when } from "./model"
import { When } from "./when"
import { TierBadge } from "@/components/domain/badges"
import { LedgerList, LedgerRow } from "@/components/domain/ledger"
import { EmptyState, PageHeader, SectionHeading } from "@/components/domain/page"
import { KeyRef, PersonName } from "@/components/domain/people"
import { ScopeList } from "@/components/domain/scope"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { useStore } from "@/lib/store"
import type { AppState, KeyRecord } from "@/lib/types"

type Answer = "keep" | "off" | "notmine"
const pending = (k: KeyRecord) => k.claim === "waiting" || k.claim === "escalated"

/** The suggested answer and why, from the facts of the key. */
function suggest(state: AppState, k: KeyRecord): { answer: Answer; text: string; why: string } {
  const dup = state.keys.find((o) => o.id === k.duplicateOf)
  if (k.flag.startsWith("OVER-PRIVILEGED")) return { answer: "keep", text: "Keep, with a narrower scope", why: "It has admin power, but its purpose needs less. Keep it and ask the tool admin for a narrower scope." }
  if (dup) return { answer: "off", text: `Move to the existing bot ${dup.id}, then turn off`, why: `${dup.name} already does the same job. Ask its owner to add your service, then turn this key off.` }
  const d = unusedDays(state, k)
  if (d > UNUSED_DAYS) return { answer: "off", text: "Turn off", why: `Nobody used it for ${Number.isFinite(d) ? `${d} days` : "its whole life"}.` }
  if (k.dependsOn) return { answer: "keep", text: "Keep if it is yours", why: `Something depends on it: ${k.dependsOn}.` }
  return { answer: "keep", text: "Keep if it is still yours", why: "It is in use. Say what it is for so it has a clear purpose." }
}

function ClaimRow({ k, done, onAnswered }: { k: KeyRecord; done: boolean; onAnswered: () => void }) {
  const { state, dispatch } = useStore()
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<Answer | null>(null)
  const [purpose, setPurpose] = useState("")
  const [days, setDays] = useState<"30" | "90">("90")
  const s = suggest(state, k)
  const canOff = allowed(state, { type: "turn_off_key", keyId: k.id })
  const answer = (a: Parameters<typeof dispatch>[0]) => { dispatch(a); onAnswered(); setOpen(false) }
  const last = k.history[k.history.length - 1]

  if (done) {
    return (
      <LedgerRow gutter={k.id}>
        <p><span className="type-label">{k.name}</span> <span className="text-ok">Answered</span></p>
        <p className="type-meta text-muted-foreground">{last?.text}</p>
      </LedgerRow>
    )
  }
  return (
    <LedgerRow gutter={k.id}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="motion-state -mx-1 block w-full rounded-chip px-1 text-left hover:bg-muted">
        <span className="flex flex-wrap items-baseline gap-x-2"><span className="type-label">{k.name}</span> <TierBadge tier={k.tier} /> <span className="text-muted-foreground">{k.tool}</span></span>
        <span className="type-meta block text-muted-foreground">Last used <When iso={k.lastUsedAt} />. Suggested: {s.text}</span>
      </button>
      {open && (
        <div className="mt-3 space-y-4 border-l pl-4">
          <div className="space-y-1.5"><p className="type-label">What this key can do</p><ScopeList scopes={k.scopes} sensitivity={k.sensitivity} /></div>
          <p><span className="type-label">Suggested: {s.text}.</span> <span className="text-muted-foreground">{s.why}</span></p>
          <div className="flex flex-wrap gap-2">
            <Button variant={s.answer === "keep" ? "default" : "outline"} aria-pressed={mode === "keep"} onClick={() => setMode("keep")}>Keep</Button>
            {canOff && <Button variant="outline" aria-pressed={mode === "off"} onClick={() => setMode("off")}>Turn off</Button>}
            <Button variant="outline" onClick={() => answer({ type: "claim_not_mine", keyId: k.id })} disabled={!allowed(state, { type: "claim_not_mine", keyId: k.id })}>Not mine</Button>
          </div>
          {!canOff && <p className="type-meta max-w-[62ch] text-muted-foreground">Turn off is not offered yet: {k.dependsOn ? `something depends on it (${k.dependsOn})` : `the key is still in use, last used ${when(state, k.lastUsedAt)}`}. Keep it, or say it is not yours and it goes to the {k.tool} admin and security.</p>}
          {mode === "keep" && (
            <div className="max-w-[62ch] space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor={`purpose-${k.id}`}>What is this key for?</Label>
                <Textarea id={`purpose-${k.id}`} value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="One sentence, for example: Sends the weekly digest to #eng-oncall" />
              </div>
              <RadioGroup value={days} onValueChange={(v) => setDays(v as "30" | "90")} aria-label="Keep for" className="flex gap-4">
                {(["30", "90"] as const).map((d) => (
                  <div key={d} className="flex items-center gap-2"><RadioGroupItem id={`d${d}-${k.id}`} value={d} /><Label htmlFor={`d${d}-${k.id}`}>Keep {d} days</Label></div>
                ))}
              </RadioGroup>
              <Button disabled={!purpose.trim()} onClick={() => answer({ type: "claim_keep", keyId: k.id, purpose, expiresInDays: Number(days) as 30 | 90 })}>Keep this key</Button>
            </div>
          )}
          {mode === "off" && (
            <div className="max-w-[62ch] space-y-3">
              <p className="text-muted-foreground">{k.dependsOn ? `This stops: ${k.dependsOn}.` : "Nothing on record depends on it."} {!k.owner ? "It has no owner, so it is paused for 14 days, then turned off. It can be turned back on." : ""}</p>
              <Button variant="destructive" onClick={() => answer({ type: "turn_off_key", keyId: k.id })}>{k.owner ? "Turn off key" : "Pause key for 14 days"}</Button>
            </div>
          )}
        </div>
      )}
    </LedgerRow>
  )
}

export function ClaimsView() {
  const { state, dispatch } = useStore()
  const me = state.viewer
  const mine = state.keys.filter((k) => k.claimWith === me && pending(k))
  const [done, setDone] = useState<string[]>([])
  const doneMine = state.keys.filter((k) => done.includes(k.id))
  const open = mine.filter((k) => !done.includes(k.id))
  const total = open.length + done.length
  const others = new Map<string, KeyRecord[]>()
  for (const k of state.keys) if (pending(k) && k.claimWith && k.claimWith !== me) others.set(k.claimWith, [...(others.get(k.claimWith) ?? []), k])

  return (
    <>
      <PageHeader
        title={open.length ? `Claims: ${open.length} ${open.length === 1 ? "key needs" : "keys need"} an answer from you` : "Claims: nothing waits on you"}
        description="A key nobody claims in 30 days is paused for 14 days, then turned off. A key that is in use or has a dependency goes to the tool admin and security instead."
      />
      {total > 0 && <p className="type-id mb-2 text-muted-foreground" role="status">{done.length} of {total} answered</p>}
      {total === 0 ? (
        <EmptyState title="No claims for you" description="Keys that ask you to keep, turn off or hand back show up here." />
      ) : (
        <LedgerList className="mb-10">
          {open.map((k) => <ClaimRow key={k.id} k={k} done={false} onAnswered={() => setDone((d) => [...d, k.id])} />)}
          {doneMine.map((k) => <ClaimRow key={k.id} k={k} done onAnswered={() => {}} />)}
        </LedgerList>
      )}
      <SectionHeading>Waiting on others</SectionHeading>
      {others.size === 0 ? (
        <EmptyState title="No other claims are open" />
      ) : (
        <div className="space-y-6">
          {[...others].map(([person, keys]) => (
            <section key={person} aria-label={person}>
              <div className="mb-1 flex items-baseline justify-between gap-3">
                <h3 className="type-label"><PersonName name={person} /> <span className="type-id text-muted-foreground">{keys.length}</span></h3>
                <Button variant="ghost" className="-mr-2.5" aria-label={`View as ${person}`} onClick={() => dispatch({ type: "view_as", person })}>View as</Button>
              </div>
              <LedgerList>
                {keys.map((k) => (
                  <LedgerRow key={k.id} gutter={<KeyRef id={k.id} />}>
                    <span className="type-label">{k.name}</span> <span className="text-muted-foreground">{k.tool}, last used <When iso={k.lastUsedAt} /></span>
                  </LedgerRow>
                ))}
              </LedgerList>
            </section>
          ))}
        </div>
      )}
    </>
  )
}
