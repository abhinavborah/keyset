"use client"
import { Check, KeyRound, Lock, Sparkles, X } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { Context } from "./context"
import { DeclineDialog } from "./decline-dialog"
import { canDecide, span, hoursBetween } from "./helpers"
import { ActionBar, Body, DetailHeader, first, Heading, PurposeBox } from "./parts"
import { StatusBadge } from "@/components/domain/badges"
import { CheckList } from "@/components/domain/check-list"
import { GrantCard } from "@/components/domain/grant-card"
import { PersonName } from "@/components/domain/people"
import { PersonAvatar } from "@/components/domain/person"
import { Stepper } from "@/components/domain/stepper"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { narrowerReason } from "@/lib/core/rules"
import { canDo, useStore } from "@/lib/store"
import type { AccessRequest } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Top of a read-only request: what happened, or who it waits on. */
function Result({ r }: { r: AccessRequest }) {
  const { state } = useStore()
  const done = r.status === "ready" || r.status === "reused"
  const tone = done ? "bg-ok-bg" : r.status === "declined" ? "bg-bad-bg" : "bg-wait-bg"
  const own = r.waitingOn === state.viewer && state.viewer === r.requester
  return (
    <div role="status" className={cn("flex flex-wrap items-start gap-x-3.5 gap-y-2 rounded-xl px-5 py-4", tone)}>
      <StatusBadge status={r.status} />
      <div className="type-read min-w-0 flex-1 basis-60">
        {done && (
          <p>
            {r.status === "reused" ? "The existing key covers this. " : r.granted ? <>Granted: {r.granted.sentence.replace(/\.$/, "")}. </> : null}
            {r.issuedKeyId && <Link href={`/keys/record?id=${encodeURIComponent(r.issuedKeyId)}`} className="type-label inline-flex min-h-8 items-center gap-1 text-primary hover:underline"><KeyRound aria-hidden size={14} strokeWidth={1.75} />{r.issuedKeyId}</Link>}
          </p>
        )}
        {r.status === "declined" && (
          <>
            <p>{r.declineReason}</p>
            <p className="text-muted-foreground">{r.declineNextStep}</p>
          </>
        )}
        {!done && r.status !== "declined" && (
          <p>
            {r.status === "with_key_owner" && r.waitingOn === state.viewer
              ? "You own the key this request touches. Answer in Chat."
              : own
                ? "You cannot decide your own request. It will move to someone else."
                : r.waitingOn
                  ? <>Read only. This waits on <PersonName name={r.waitingOn} avatar className="type-label align-middle" />, target {r.targetTime}.</>
                  : "Read only. Nothing is left to decide."}
          </p>
        )}
      </div>
    </div>
  )
}

export function DecisionDetail({ r }: { r: AccessRequest }) {
  const { state, dispatch } = useStore()
  const decide = canDecide(state, r)
  const wider = r.status === "with_security" && r.toolAdminApproved === "narrower"
  const askedOk = canDo(state, { type: "approve", requestId: r.id, grant: "asked" })
  const askedBlock = wider ? `${r.toolAdmin} approved the narrower grant. A wider grant must go back to ${r.toolAdmin}.` : askedOk.ok ? "" : askedOk.reason
  const [pick, setPick] = useState<"asked" | "narrower">(r.narrower ? "narrower" : "asked")
  const [confirm, setConfirm] = useState(false)
  const sel = r.narrower ? pick : "asked"
  const chosen = canDo(state, { type: "approve", requestId: r.id, grant: sel })
  const send = () => dispatch({ type: "approve", requestId: r.id, grant: sel })

  let cards: React.ReactNode
  if (!decide) {
    cards = r.granted ? (
      <GrantCard grant={r.granted} label="Granted" />
    ) : (
      <div className={cn("grid gap-4", r.narrower && "md:grid-cols-2")}>
        {r.narrower && <GrantCard grant={r.narrower} label="Suggested" />}
        <GrantCard grant={r.asked} label="As asked" />
      </div>
    )
  } else if (!r.narrower) {
    cards = <GrantCard grant={r.asked} label="As asked" />
  } else {
    cards = (
      <div className="grid gap-4 md:grid-cols-2" role="presentation">
        <GrantCard grant={r.narrower} label="Suggested" name={`grant-${r.id}`} selected={sel === "narrower"} onSelect={() => setPick("narrower")} />
        {askedBlock ? (
          <div className="grid content-start gap-2">
            <div className="opacity-60"><GrantCard grant={r.asked} label="As asked" /></div>
            <p className="type-meta flex items-start gap-1.5 text-muted-foreground"><Lock aria-hidden size={14} strokeWidth={1.75} className="mt-0.5 shrink-0" />{askedBlock}</p>
          </div>
        ) : (
          <GrantCard grant={r.asked} label="As asked" name={`grant-${r.id}`} selected={sel === "asked"} onSelect={() => setPick("asked")} />
        )}
      </div>
    )
  }

  const note = decide
    ? [r.tier === "3" && r.status === "with_tool_admin" ? "Security decides after you." : "", `${first(r.requester)} sees your choice at once.`].filter(Boolean).join(" ")
    : undefined

  return (
    <>
      <Body>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
          <DetailHeader r={r} />
          {!decide && <Result r={r} />}
          <PurposeBox r={r} />
          <Stepper request={r} />
          {r.toolAdminApproved && r.status === "with_security" && (
            <p className="type-read flex flex-wrap items-center gap-2"><PersonAvatar name={r.toolAdmin} size={20} />{r.toolAdmin} approved {r.toolAdminApproved === "narrower" ? "the narrower grant" : "as asked"}.{r.toolAdminApproved === "narrower" && <span className="text-muted-foreground">{narrowerReason(r.target)}</span>}</p>
          )}
          <div className="grid gap-2.5">
            <Heading>{decide ? "Choose what the key can do" : r.granted ? "What the key can do" : "What the key could do"}</Heading>
            {cards}
            {r.narrower && decide && !r.toolAdminApproved && (
              <p className="type-read flex items-center gap-2 text-muted-foreground"><Sparkles aria-hidden size={15} strokeWidth={1.75} className="shrink-0" />{narrowerReason(r.target).split(". ")[0]}.</p>
            )}
          </div>
          <Context r={r} />
        </div>
      </Body>
      {decide ? (
        <ActionBar note={chosen.ok ? note : chosen.reason}>
          <DeclineDialog r={r} />
          <Button
            disabled={!chosen.ok}
            onClick={() => (sel === "asked" && r.narrower && r.tier === "3" ? setConfirm(true) : send())}
          >
            <Check aria-hidden />{sel === "narrower" ? "Approve narrower" : "Approve as asked"}
          </Button>
        </ActionBar>
      ) : (
        <ActionBar note={r.waitingOn ? `Waiting on ${r.waitingOn}${r.stageSince ? `, ${span(hoursBetween(state.now, r.stageSince))} so far` : ""}.` : "Nothing is left to decide."} />
      )}
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve the whole grant?</DialogTitle>
            <DialogDescription>A narrower grant is on offer. As asked, the key could reach this for {r.asked.duration}:</DialogDescription>
          </DialogHeader>
          <CheckList can={r.asked.can.map((c) => c.text)} warn={r.asked.can.map((c) => !!c.risk)} />
          <DialogFooter>
            <DialogClose asChild><Button variant="outline"><X aria-hidden />Go back</Button></DialogClose>
            <Button variant="danger" onClick={() => { setConfirm(false); send() }}>Approve as asked</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
