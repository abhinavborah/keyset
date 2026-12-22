"use client"
import { Check } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"

import { Button } from "@/components/chat/touch"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { canDo, canRenew, needsRenewalReason, renewalDays, useStore } from "@/lib/store"
import type { KeyRecord } from "@/lib/types"
import { TurnOffDialog } from "./turn-off-dialog"

/**
 * The buttons that answer a renewal. The Chat card and the key record both use them, so there is one version of the logic.
 * The core decides: nothing shows unless canRenew accepts the viewer. Null when the viewer cannot act.
 */
export function RenewActions({ k }: { k: KeyRecord }) {
  const { state, dispatch } = useStore()
  const id = useId()
  const [reason, setReason] = useState("")
  const [touched, setTouched] = useState(false)
  const [saying, setSaying] = useState(false)
  const [offOpen, setOffOpen] = useState(false)
  if (canRenew(state, k) !== "") return null

  const asAdmin = k.renewal === "with_admin"
  const needs = needsRenewalReason(state, k)
  const missing = touched && !reason.trim()
  const days = renewalDays(k)
  const off = canDo(state, { type: "turn_off_key", keyId: k.id })
  const field = (label: string, hint?: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Textarea id={id} rows={2} aria-invalid={missing} aria-describedby={missing ? `${id}-err` : undefined} value={reason} onChange={(e) => setReason(e.target.value)} />
      {hint && !missing && <p className="type-meta text-muted-foreground">{hint}</p>}
      {missing && <p id={`${id}-err`} role="alert" className="type-meta text-bad">Write a reason first.</p>}
    </div>
  )
  const guard = (go: () => void) => () => {
    if (!reason.trim()) {
      setTouched(true)
      return void document.getElementById(id)?.focus()
    }
    go()
  }

  if (asAdmin) {
    return (
      <div className="space-y-3">
        {saying && field("Give a reason for saying no", "The owner reads this.")}
        <div className="flex flex-wrap items-center gap-2">
          {saying ? (
            <>
              <Button variant="destructive" onClick={guard(() => dispatch({ type: "refuse_renewal", keyId: k.id, reason }))}>Send no</Button>
              <Button variant="ghost" onClick={() => { setSaying(false); setTouched(false) }}>Cancel</Button>
            </>
          ) : (
            <>
              <Button onClick={() => dispatch({ type: "renew_key", keyId: k.id, reason: "" })}><Check aria-hidden />Confirm renewal</Button>
              <Button variant="outline" onClick={() => setSaying(true)}>Say no</Button>
            </>
          )}
        </div>
      </div>
    )
  }

  const tier3 = k.tier === "3"
  const renew = () => dispatch({ type: "renew_key", keyId: k.id, reason })
  return (
    <div className="space-y-3">
      {needs && field("Why is it still needed?", k.lastUsedAt ? "Nothing used it for 90 days or more. The reason goes into the history." : "Nobody used it yet. The reason goes into the history.")}
      <div className="flex flex-wrap items-center gap-2">
        <Button onClick={needs ? guard(renew) : renew}>{tier3 ? `Ask to renew for ${days} days` : `Renew for ${days} days`}</Button>
        {off.ok && <Button variant="ghost" onClick={() => setOffOpen(true)}>Turn it off</Button>}
      </div>
      {tier3 && <p className="type-meta text-muted-foreground">This is a Tier 3 key. A tool admin confirms before it counts.</p>}
      <TurnOffDialog keyRecord={k} open={offOpen} onOpenChange={setOffOpen} />
    </div>
  )
}

/**
 * A button that answers a card goes away with the answer, and the focus would fall to the page start.
 * When the card stops asking and the focus is lost, move it to the result. Put the ref on a text with tabIndex -1.
 */
export function useFocusResult<T extends HTMLElement>(open: boolean) {
  const ref = useRef<T>(null)
  const was = useRef(open)
  useEffect(() => {
    if (was.current && !open && (!document.activeElement || document.activeElement === document.body)) ref.current?.focus()
    was.current = open
  })
  return ref
}
