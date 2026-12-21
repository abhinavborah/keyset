"use client"
import { Check, History, Link2, PenLine, Power } from "lucide-react"
import { useState } from "react"

import { TierBadge } from "@/components/domain/badges"
import { FactRow, KeyIdentity } from "@/components/domain/key-identity"
import { ScopeList } from "@/components/domain/scope"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { UNUSED_DAYS, unusedDays, usedSentence } from "@/components/keys/model"
import { ifOffText } from "@/components/keys/problems"
import { handoverLine } from "@/components/keys/renew-block"
import { canDo, useStore } from "@/lib/store"
import type { Action, AppState, KeyRecord } from "@/lib/types"

type Mode = "keep" | "off" | null

/** The suggested answer and why, from the facts of the key. */
function suggest(state: AppState, k: KeyRecord): string {
  const dup = state.keys.find((o) => o.id === k.duplicateOf)
  if (k.flag.startsWith("OVER-PRIVILEGED")) return "It has admin power, but its purpose needs less. Keep it and ask the tool admin for a narrower scope."
  if (dup) return `${dup.name} already does the same job. Ask its owner to add your service, then turn this key off.`
  const d = unusedDays(state, k)
  if (d > UNUSED_DAYS) return "Turn it off unless you still need it."
  if (k.dependsOn) return `Something depends on it: ${k.dependsOn}. Keep it if it is yours.`
  return "It is in use. Keep it if it is yours, and say what it is for."
}

/** One key the viewer must answer: Turn off, Keep it (purpose and end date) or Not mine. */
export function ClaimCard({ k, done, onAnswered }: { k: KeyRecord; done: boolean; onAnswered: () => void }) {
  const { state, dispatch } = useStore()
  const [mode, setMode] = useState<Mode>(null)
  const [purpose, setPurpose] = useState(k.purpose)
  const [days, setDays] = useState<"30" | "90">("90")
  const [refused, setRefused] = useState("")
  const last = k.history[k.history.length - 1]
  const answer = (a: Action) => {
    const can = canDo(state, a)
    if (!can.ok) return setRefused(can.reason)
    dispatch(a)
    onAnswered()
  }
  const chooseOff = () => {
    const can = canDo(state, { type: "turn_off_key", keyId: k.id })
    setRefused(can.ok ? "" : can.reason)
    setMode(can.ok ? "off" : null)
  }
  const notMine = canDo(state, { type: "claim_not_mine", keyId: k.id })

  return (
    <article data-tour={done ? undefined : "claims-card"} className="flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-card" aria-label={k.name}>
      <header className="flex items-start justify-between gap-3">
        <KeyIdentity keyRecord={k} />
        <TierBadge tier={k.tier} />
      </header>
      {done ? (
        <p className="flex items-start gap-2" role="status">
          <Check aria-hidden size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-ok" />
          <span><span className="type-label">Answered.</span> <span className="text-muted-foreground">{last?.text}</span></span>
        </p>
      ) : (
        <>
          {handoverLine(k, state) && <p className="type-label">{handoverLine(k, state)}</p>}
          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-muted-foreground">
            <FactRow icon={<History aria-hidden size={15} strokeWidth={1.75} />}>{usedSentence(state, k)}</FactRow>
            <FactRow icon={<PenLine aria-hidden size={15} strokeWidth={1.75} />}>{(k.creatorStatus === "left" || state.left.includes(k.createdBy)) ? `Made by ${k.createdBy}, who has left Kestrel` : `Made by ${k.createdBy}`}</FactRow>
            <FactRow icon={<Link2 aria-hidden size={15} strokeWidth={1.75} />}>{k.dependsOn ? ifOffText(k.dependsOn) : "Nothing depends on it"}</FactRow>
          </div>
          <p data-tour="claims-advice" className="type-meta text-muted-foreground">{suggest(state, k)}</p>
          <div data-tour="claims-answer" className="flex flex-wrap items-center gap-2">
            <Button variant="destructive" aria-pressed={mode === "off"} onClick={chooseOff}><Power aria-hidden />Turn off</Button>
            <Button variant="outline" aria-pressed={mode === "keep"} onClick={() => { setRefused(""); setMode("keep") }}>Keep it</Button>
            <Button variant="ghost" className="ml-auto" disabled={!notMine.ok} onClick={() => answer({ type: "claim_not_mine", keyId: k.id })}>Not mine</Button>
          </div>
          {!notMine.ok && <p className="type-meta text-muted-foreground">{notMine.reason}</p>}
          {refused && (
            <Alert role="alert">
              <AlertTitle>Turn off is not possible yet</AlertTitle>
              <AlertDescription>{refused} Keep it, or say it is not yours. It then goes to the {k.tool} admin and security.</AlertDescription>
            </Alert>
          )}
          {mode === "keep" && (
            <div className="space-y-3 border-t pt-4">
              <div className="space-y-1.5"><p className="type-label">What this key can do</p><ScopeList scopes={k.scopes} sensitivity={k.sensitivity} /></div>
              <div className="space-y-1.5">
                <Label htmlFor={`purpose-${k.id}`}>What is this key for?</Label>
                <Textarea id={`purpose-${k.id}`} value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="One sentence, for example: Sends the weekly digest to #eng-oncall" />
              </div>
              <RadioGroup value={days} onValueChange={(v) => setDays(v as "30" | "90")} aria-label="Keep for" className="flex gap-4">
                {(["30", "90"] as const).map((n) => (
                  <div key={n} className="flex items-center gap-2"><RadioGroupItem id={`d${n}-${k.id}`} value={n} /><Label htmlFor={`d${n}-${k.id}`}>Keep {n} days</Label></div>
                ))}
              </RadioGroup>
              <Button disabled={!purpose.trim()} onClick={() => answer({ type: "claim_keep", keyId: k.id, purpose, expiresInDays: Number(days) as 30 | 90 })}>Keep this key</Button>
            </div>
          )}
          {mode === "off" && (
            <div className="space-y-3 border-t pt-4">
              <p className="text-muted-foreground">{k.dependsOn ? `This stops: ${k.dependsOn}.` : "Nothing on record depends on it."} {!k.owner ? "It has no owner, so it is paused for 14 days, then turned off. It can be turned back on." : ""}</p>
              <Button variant="danger" onClick={() => answer({ type: "turn_off_key", keyId: k.id })}>{k.owner ? "Turn off key" : "Pause key for 14 days"}</Button>
            </div>
          )}
        </>
      )}
    </article>
  )
}
