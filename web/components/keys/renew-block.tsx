"use client"
import { useEffect, useRef, useState } from "react"
import { CalendarClock, Hourglass, UserRoundCheck } from "lucide-react"

import { PersonName } from "@/components/domain/people"
import { dayText } from "@/lib/core/time.ts"
import { canRenew, useStore } from "@/lib/store"
import type { AppState, KeyRecord } from "@/lib/types"
import { RenewActions, useFocusResult } from "./renew-actions"

const day = dayText

/** The end of a key's life, in one sentence per case. Null when the key has nothing to say. Chat and the key record share it. */
export function sunsetLine(state: AppState, k: KeyRecord): { title: string; text: React.ReactNode } | null {
  if (k.status !== "active" || !k.expiresAt || k.tier.startsWith("Emergency")) return null
  const left = k.expiresAt
  if (k.renewalRefused) return { title: "Renewal refused", text: <><PersonName name={k.renewalWith} /> said no. The key ends on {day(state.now, left)}.</> }
  if (k.graceUntil) return { title: "In grace", text: <>It passed its end date but is in use, so it still works until {day(state.now, k.graceUntil)}. <PersonName name={k.renewalWith} /> renews it or turns it off.</> }
  if (k.renewal === "with_admin") return { title: "With the tool admin", text: <><PersonName name={k.renewalBy} /> asked to renew it. <PersonName name={k.renewalWith} /> confirms or says no. It ends on {day(state.now, left)} until then.</> }
  if (k.renewal === "reminded") return { title: "Reminder sent", text: <>It ends on {day(state.now, left)}. <PersonName name={k.owner} /> or the fallback owner can renew it now.</> }
  return null
}

/** The handover line for a key whose owner left. Null when there is none to answer. */
export function handoverLine(k: KeyRecord, state: AppState): React.ReactNode {
  if (!k.handoverFrom || (k.claim !== "waiting" && k.claim !== "escalated")) return null
  const at = [...k.history].reverse().find((e) => e.text.startsWith(`${k.handoverFrom} left`))?.at
  const who = k.claimWith || k.owner
  const by = k.claimDue ? ` by ${day(state.now, k.claimDue)}` : ""
  return <><PersonName name={k.handoverFrom} showLeft={false} /> left{at ? ` on ${day(state.now, at)}` : ""}. {who === state.viewer ? "You keep" : <><PersonName name={who} /> keeps</>} it or turn{who === state.viewer ? "" : "s"} it off{by}.</>
}

/** The block at the top of a key record: the reminder, the renewal question, the grace, a no, a handover. */
export function RenewBlock({ k }: { k: KeyRecord }) {
  const { state } = useStore()
  const line = sunsetLine(state, k)
  const handover = handoverLine(k, state)
  const why = canRenew(state, k)
  const result = useFocusResult<HTMLHeadingElement>(why === "")
  // After an answer the block may have nothing left to say. Keep the answer as one line, so the focus has a place to go.
  const [done, setDone] = useState("")
  const doneRef = useRef<HTMLParagraphElement>(null)
  const wasOpen = useRef(why === "")
  const empty = !line && !handover
  useEffect(() => {
    if (wasOpen.current && why !== "" && empty) setDone(k.history[k.history.length - 1]?.text ?? "")
    wasOpen.current = why === ""
  }, [why, empty, k.history])
  useEffect(() => { if (done) doneRef.current?.focus() }, [done])
  if (empty) return done ? <section aria-label="End of the key" className="mb-5 rounded-xl border bg-card p-5 shadow-card"><p ref={doneRef} tabIndex={-1} className="outline-none">{done}</p></section> : null
  return (
    <section aria-label="End of the key" data-tour="rec-renew" className="mb-5 rounded-xl border bg-card p-5 shadow-card">
      {line && (
        <div className="space-y-3">
          <h2 ref={result} tabIndex={-1} className="type-label flex items-center gap-2 outline-none">
            {k.graceUntil ? <Hourglass aria-hidden size={16} strokeWidth={1.75} className="text-bad" /> : <CalendarClock aria-hidden size={16} strokeWidth={1.75} className="text-primary" />}
            {line.title}
          </h2>
          <p className="text-muted-foreground">{line.text}</p>
          <RenewActions k={k} />
          {why && !k.renewalRefused && k.renewal !== "" && <p className="type-meta text-muted-foreground">{why}</p>}
        </div>
      )}
      {handover && (
        <p className={`flex items-start gap-2.5 ${line ? "mt-4 border-t pt-4" : ""}`}>
          <UserRoundCheck aria-hidden size={16} strokeWidth={1.75} className="mt-1 shrink-0 text-primary" />
          <span>{handover}</span>
        </p>
      )}
    </section>
  )
}
