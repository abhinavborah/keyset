"use client"
import { Check, KeyRound, Lock, Siren, Route, X } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { Context, DuplicateFlag } from "./context"
import { DeclineDialog } from "./decline-dialog"
import { shownGrant } from "./title"
import { atText, canDecide, dueAt, hoursBetween, minutesTo, span, spanMin } from "./helpers"
import { ActionBar, Body, DetailHeader, first, Heading, PurposeBox } from "./parts"
import { requestStatus, StatusBadge } from "@/components/domain/badges"
import { CheckList } from "@/components/domain/check-list"
import { GrantCard } from "@/components/domain/grant-card"
import { PersonName } from "@/components/domain/people"
import { PersonAvatar } from "@/components/domain/person"
import { Stepper } from "@/components/domain/stepper"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { securityFor } from "@/lib/core/data.ts"
import { narrowerReason } from "@/lib/core/rules"
import { canDo, useStore } from "@/lib/store"
import type { AccessRequest } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Top of a read-only request: what happened, or who it waits on. */
function Result({ r }: { r: AccessRequest }) {
  const { state } = useStore()
  const done = r.status === "ready" || r.status === "reused"
  const tone = done ? "wash bg-ok-bg" : r.status === "declined" ? "wash bg-bad-bg" : "wash bg-wait-bg"
  const own = r.waitingOn === state.viewer && state.viewer === r.requester
  return (
    <div role="status" className={cn("flex flex-wrap items-start gap-x-3.5 gap-y-2 rounded-xl px-5 py-4", tone)}>
      <StatusBadge status={requestStatus(r, state.keys)} />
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
              ? "A key you own already does this. Add the service to it, or say no and the tool admin decides."
              : own
                ? "You cannot decide your own request. It will move to someone else."
                : r.waitingOn
                  ? <>Read only. This waits on <PersonName name={r.waitingOn} avatar className="type-label align-middle" />, due {atText(state.now, dueAt(r))}.</>
                  : "Read only. Nothing is left to decide."}
          </p>
        )}
      </div>
    </div>
  )
}

/** Who decides, by when, and who gets it if nobody answers. */
function DecideNote({ r }: { r: AccessRequest }) {
  const { state } = useStore()
  // The same pick the clock makes when nobody answers (escalate in the core). No name, no promise.
  const next = r.status === "with_security" ? securityFor(r.requester, [state.viewer, ...r.decidedBy]) : ""
  const backup = r.status === "with_tool_admin" && r.backupToolAdmin && r.backupToolAdmin !== state.viewer
    ? ` No answer by then moves it to your backup, ${r.backupToolAdmin}.`
    : next && next !== state.viewer ? ` No answer by then moves it to ${next}.` : ""
  return (
    <p role="status" className="type-read rounded-xl wash bg-wait-bg px-5 py-3"><span className="type-label">You decide.</span> Answer by {atText(state.now, dueAt(r))}.{backup}</p>
  )
}

/** Emergency with admin power: the person with minutes to decide sees the incident, the reason and the time first. */
function Incident({ r }: { r: AccessRequest }) {
  const { state } = useStore()
  const left = minutesTo(state.now, dueAt(r))
  return (
    <div role="timer" aria-live="off" className="grid gap-1 rounded-xl wash bg-wait-bg px-5 py-4">
      <p className="type-title flex items-center gap-2 text-wait"><Siren aria-hidden size={20} strokeWidth={1.75} />{left > 0 ? `${spanMin(left)} left to answer` : "Answer now"}</p>
      <p className="type-read"><span className="type-label">Incident:</span> <span className="type-id break-all">{r.incidentLink || "none given"}</span></p>
      <p className="type-read"><span className="type-label">Reason:</span> {r.purpose}</p>
    </div>
  )
}

export function DecisionDetail({ r }: { r: AccessRequest }) {
  const { state, dispatch } = useStore()
  const decide = canDecide(state, r)
  const keyOwner = r.status === "with_key_owner" && r.waitingOn === state.viewer && state.viewer !== r.requester
  const reply = (accept: boolean) => canDo(state, { type: "owner_reply", requestId: r.id, accept })
  const accepted = reply(true)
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
      <GrantCard grant={shownGrant(r.granted)} label="Granted" />
    ) : (
      <div className={cn("grid gap-4", r.narrower && "min-[1100px]:grid-cols-2")}>
        {r.narrower && <GrantCard grant={shownGrant(r.narrower)} label="Suggested" />}
        <GrantCard grant={shownGrant(r.asked)} label="As asked" />
      </div>
    )
  } else if (!r.narrower) {
    cards = <GrantCard grant={shownGrant(r.asked)} label="As asked" />
  } else {
    cards = (
      <div className="grid gap-4 min-[1100px]:grid-cols-2" role="presentation">
        <GrantCard grant={shownGrant(r.narrower)} label="Suggested" name={`grant-${r.id}`} selected={sel === "narrower"} onSelect={() => setPick("narrower")} />
        {askedBlock ? (
          <div className="grid content-start gap-2">
            <div className="opacity-60"><GrantCard grant={shownGrant(r.asked)} label="As asked" /></div>
            <p className="type-meta flex items-start gap-1.5 text-muted-foreground"><Lock aria-hidden size={14} strokeWidth={1.75} className="mt-0.5 shrink-0" />{askedBlock}</p>
          </div>
        ) : (
          <GrantCard grant={shownGrant(r.asked)} label="As asked" name={`grant-${r.id}`} selected={sel === "asked"} onSelect={() => setPick("asked")} />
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
          {r.status === "with_oncall_admin" && <Incident r={r} />}
          {!decide && <Result r={r} />}
          {decide && r.status !== "with_oncall_admin" && <DecideNote r={r} />}
          <PurposeBox r={r} />
          <div data-tour="appr-steps"><Stepper request={r} /></div>
          {r.toolAdminApproved && r.status === "with_security" && (
            <p className="type-read flex flex-wrap items-center gap-2"><PersonAvatar name={r.toolAdmin} size={20} />{r.toolAdmin} approved {r.toolAdminApproved === "narrower" ? "the narrower grant" : "as asked"}.{r.toolAdminApproved === "narrower" && <span className="text-muted-foreground">{narrowerReason(r.target)}</span>}</p>
          )}
          <DuplicateFlag r={r} />
          <div data-tour="appr-grant" className="grid gap-2.5">
            <Heading>{decide ? "Choose what the key can do" : r.granted ? "What the key can do" : "What the key could do"}</Heading>
            {cards}
            {r.narrower && decide && !r.toolAdminApproved && (
              <p className="type-read flex items-center gap-2 text-muted-foreground"><Route aria-hidden size={15} strokeWidth={1.75} className="shrink-0" />{narrowerReason(r.target).split(". ")[0]}.</p>
            )}
          </div>
          <Context r={r} />
        </div>
      </Body>
      {decide ? (
        <ActionBar note={chosen.ok ? note : chosen.reason}>
          <DeclineDialog r={r} />
          <Button
            variant="approve"
            disabled={!chosen.ok}
            onClick={() => (sel === "asked" && r.narrower && r.tier === "3" ? setConfirm(true) : send())}
          >
            <Check aria-hidden />{sel === "narrower" ? "Approve narrower" : "Approve as asked"}
          </Button>
        </ActionBar>
      ) : keyOwner ? (
        <ActionBar note={accepted.ok ? `Yes adds the service to your key and no new key is made. No sends the request to ${r.toolAdmin} as a new-key request.` : accepted.reason}>
          <Button variant="outline" disabled={!reply(false).ok} onClick={() => dispatch({ type: "owner_reply", requestId: r.id, accept: false })}>No, send a new-key request</Button>
          <Button disabled={!accepted.ok} onClick={() => dispatch({ type: "owner_reply", requestId: r.id, accept: true })}><Check aria-hidden />Add the service</Button>
        </ActionBar>
      ) : (
        <ActionBar note={r.waitingOn ? (r.waitingOn === state.viewer ? (state.viewer === r.requester ? "You cannot decide your own request." : "This waits on you.") : `Waiting on ${r.waitingOn}${r.stageSince ? `, ${span(hoursBetween(state.now, r.stageSince))} so far` : ""}.`) : "Nothing is left to decide."} />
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
