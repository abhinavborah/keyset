"use client"
import { X } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { declineReasons, useStore } from "@/lib/store"
import type { AccessRequest } from "@/lib/types"

/** Decline: pick a reason, see the message the requester gets, send it. */
export function DeclineDialog({ r }: { r: AccessRequest }) {
  const { state, dispatch } = useStore()
  // The key owner may already have said no. Then "ask the owner" is not first, and it does not send the requester back to that person.
  const refused = r.history.some((e) => e.text.includes("said no"))
  const base = declineReasons(state, r)
  const reasons = refused
    ? [...base.filter((x) => x.reason !== "A key already does this"), ...base.filter((x) => x.reason === "A key already does this").map((x) => ({ ...x, nextStep: "Your request for a new key is declined. Ask again with a different purpose, or use the existing key." }))]
    : base
  const [i, setI] = useState(0)
  const [open, setOpen] = useState(false)
  const pick = reasons[Math.min(i, reasons.length - 1)]
  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setI(0) }}>
      <DialogTrigger asChild><Button variant="destructive"><X aria-hidden />Decline</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Decline {r.id}</DialogTitle>
          <DialogDescription>Pick the reason. {r.requester.split(" ")[0]} gets the message below, with the next step.</DialogDescription>
        </DialogHeader>
        <RadioGroup value={String(i)} onValueChange={(v) => setI(Number(v))} aria-label="Reason">
          {reasons.map((x, n) => (
            <Label key={x.reason} htmlFor={`why-${n}`} className="motion-state flex min-h-11 cursor-pointer items-center gap-2.5 rounded-control border px-3 py-2 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-ok-bg/50 hover:bg-muted">
              <RadioGroupItem value={String(n)} id={`why-${n}`} />
              {x.reason}
            </Label>
          ))}
        </RadioGroup>
        <div className="rounded-xl border bg-muted/40 p-3.5" aria-live="polite">
          <p className="type-meta mb-1 text-muted-foreground">{r.requester} will get</p>
          <p>Your {r.tool} request {r.id} was declined. Reason: {pick.reason}. Next step: {pick.nextStep}</p>
        </div>
        <DialogFooter>
          <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
          <Button variant="danger" onClick={() => { dispatch({ type: "decline", requestId: r.id, reason: pick.reason, nextStep: pick.nextStep }); setOpen(false) }}>
            Decline and send this
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
