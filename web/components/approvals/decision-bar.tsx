"use client"
import { useState } from "react"

import { canDecide } from "./helpers"
import { EMERGENCY_STATES, useCanManage } from "./emergency"
import { StatusBadge } from "@/components/domain/badges"
import { PersonName } from "@/components/domain/people"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { declineReasons, useStore, verbPhrase } from "@/lib/store"
import type { AccessRequest } from "@/lib/types"

const Bar = ({ children, note }: { children?: React.ReactNode; note?: React.ReactNode }) => (
  <div className="sticky bottom-0 z-10 -mx-4 mt-8 border-t bg-background px-4 py-3 md:-mx-0 md:px-0" role="group" aria-label="Decision">
    {note && <p className="type-meta mb-2">{note}</p>}
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </div>
)

function DeclineDialog({ r }: { r: AccessRequest }) {
  const { state, dispatch } = useStore()
  const reasons = declineReasons(state, r)
  const [i, setI] = useState(0)
  const [open, setOpen] = useState(false)
  const pick = reasons[Math.min(i, reasons.length - 1)]
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setI(0) }}>
      <DialogTrigger asChild><Button variant="destructive">Decline</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Decline {r.id}</DialogTitle>
          <DialogDescription>Pick the reason. The requester gets the text below.</DialogDescription>
        </DialogHeader>
        <RadioGroup value={String(i)} onValueChange={(v) => setI(Number(v))} aria-label="Reason">
          {reasons.map((x, n) => (
            <div key={x.reason} className="flex items-center gap-2">
              <RadioGroupItem value={String(n)} id={`why-${n}`} />
              <Label htmlFor={`why-${n}`}>{x.reason}</Label>
            </div>
          ))}
        </RadioGroup>
        <div className="rounded-panel border p-3">
          <p className="type-id mb-1 text-muted-foreground">{r.requester} will get</p>
          <p>Your {r.tool} request {r.id} was declined. Reason: {pick.reason}. Next step: {pick.nextStep}</p>
        </div>
        <DialogFooter>
          <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
          <Button variant="destructive" onClick={() => { dispatch({ type: "decline", requestId: r.id, reason: pick.reason, nextStep: pick.nextStep }); setOpen(false) }}>
            Decline and send this
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function DecisionBar({ r }: { r: AccessRequest }) {
  const { state, dispatch } = useStore()
  const manage = useCanManage(r.tool)

  if (EMERGENCY_STATES.includes(r.status)) {
    const related = state.keys.find((k) => k.id === r.relatedKey)
    const blocked = !!related && !related.owner
    const reviewer = r.status === "emergency_ended" && r.waitingOn === state.viewer && state.viewer !== r.requester
    return (
      <Bar note={r.status === "reviewed" ? <StatusBadge status="reviewed" /> : undefined}>
        {r.status === "emergency_live" && manage && (
          <Button variant="destructive" onClick={() => dispatch({ type: "turn_off_key", keyId: r.issuedKeyId })}>Turn off now</Button>
        )}
        {r.status === "emergency_live" && !manage && <p className="text-muted-foreground">Read only. A tool admin or security can turn this key off.</p>}
        {reviewer && (
          <>
            <Button disabled={blocked} aria-describedby={blocked ? "review-why" : undefined} onClick={() => dispatch({ type: "mark_reviewed", requestId: r.id })}>Mark reviewed</Button>
            {blocked && <p id="review-why" className="text-muted-foreground">Give {related!.id} an owner first. The review cannot close while it has none.</p>}
          </>
        )}
        {r.status === "emergency_ended" && !reviewer && (
          <p className="text-muted-foreground">Read only. The review waits on <PersonName name={r.waitingOn} className="type-label text-foreground" />.</p>
        )}
      </Bar>
    )
  }

  if (!canDecide(state, r)) {
    const own = r.waitingOn === state.viewer && state.viewer === r.requester
    return (
      <Bar>
        <p className="text-muted-foreground">
          {r.status === "with_key_owner" && r.waitingOn === state.viewer
            ? "You own the key this request touches. Answer in Chat."
            : own
              ? "You cannot decide your own request. It will move to someone else."
              : r.waitingOn
                ? <>Read only. This waits on <PersonName name={r.waitingOn} className="type-label text-foreground" />.</>
                : "Read only. Nothing is left to decide."}
        </p>
      </Bar>
    )
  }

  const wider = r.status === "with_security" && r.toolAdminApproved === "narrower"
  const narrowFirst = !!r.narrower
  return (
    <Bar
      note={
        wider ? (
          <>{r.toolAdmin} approved the narrower grant. A wider grant must go back to {r.toolAdmin}, so Approve as asked is not offered.</>
        ) : r.tier === "3" ? (
          <>Approve as asked gives {verbPhrase(r.asked.title ?? r.asked.sentence)} for {r.asked.duration}.</>
        ) : undefined
      }
    >
      {narrowFirst && <Button onClick={() => dispatch({ type: "approve", requestId: r.id, grant: "narrower" })}>Approve narrower</Button>}
      {!wider && (
        <Button variant={narrowFirst ? "outline" : "default"} onClick={() => dispatch({ type: "approve", requestId: r.id, grant: "asked" })}>Approve as asked</Button>
      )}
      <DeclineDialog r={r} />
    </Bar>
  )
}
