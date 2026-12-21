"use client"
import Link from "next/link"
import { useState } from "react"

import { allowed, clockOf, isOpen } from "./rules"
import { RiskMark, StatusBadge, TierBadge } from "@/components/domain/badges"
import { LedgerRow } from "@/components/domain/ledger"
import { KeyRef, PersonName } from "@/components/domain/people"
import { StatusTracker } from "@/components/domain/record"
import { GrantCompare } from "@/components/domain/scope"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { adminsOf } from "@/lib/core/data.ts"
import { narrowerReason } from "@/lib/core/rules.ts"
import { ago, declineReasons, useStore } from "@/lib/store"
import type { AccessRequest, Grant, Message } from "@/lib/types"

function Msg({ m, title, aside, children }: { m: Message; title: React.ReactNode; aside?: React.ReactNode; children?: React.ReactNode }) {
  const { state } = useStore()
  const day = ago(state, m.at)
  return (
    <LedgerRow gutter={<>{clockOf(m.at)}{day !== "today" && <span className="block" title={m.at.slice(0, 10)}>{day}</span>}</>}>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="type-label">Keybot</span>
        <span className="type-label">{title}</span>
        {aside}
      </div>
      <div className="mt-1.5 space-y-3">{children}</div>
    </LedgerRow>
  )
}

const useRequest = (m: Message) => {
  const { state } = useStore()
  return state.requests.find((r) => r.id === m.requestId)
}

function CanList({ grant }: { grant: Grant }) {
  return (
    <ul className="space-y-1">
      {grant.can.map((c) => (
        <li key={c.text} className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{c.text}</span>
          {c.risk && <RiskMark risk={c.risk} />}
        </li>
      ))}
    </ul>
  )
}

const Fallback = ({ m }: { m: Message }) => (
  <Msg m={m} title="Notice">
    <p>{m.text}</p>
  </Msg>
)

function StatusMessage({ m }: { m: Message }) {
  const r = useRequest(m)
  const { state } = useStore()
  if (!r) return <Fallback m={m} />
  // Only the newest status message of a request carries the live tracker.
  const latest = state.messages.findLast((x) => x.kind === "status" && x.requestId === r.id)?.id === m.id
  return (
    <Msg m={m} title={<>Request <span className="type-id">{r.id}</span>, {r.tool}</>} aside={<><TierBadge tier={r.tier} /><StatusBadge status={r.status} who={r.waitingOn || undefined} /></>}>
      <p>{m.text}</p>
      {latest && <StatusTracker request={r} />}
    </Msg>
  )
}

function OutcomeBody({ r, m }: { r: AccessRequest; m: Message }) {
  if (r.status === "declined")
    return (
      <>
        <p>Reason: {r.declineReason}</p>
        <p className="text-muted-foreground">Next step: {r.declineNextStep}</p>
      </>
    )
  if (r.status === "reused") return <p>{m.text}</p>
  const narrower = !!r.granted && !!r.narrower && r.granted.scopes === r.narrower.scopes
  return (
    <>
      <p>{narrower ? "You got less than you asked for." : "You got what you asked for."} {r.issuedKeyId && <>Key <KeyRef id={r.issuedKeyId} /> is yours.</>}</p>
      {narrower && r.narrower ? (
        <>
          <p className="text-muted-foreground">{narrowerReason(r.target)}</p>
          <GrantCompare asked={r.asked} narrower={r.narrower} />
        </>
      ) : (
        r.granted && <CanList grant={r.granted} />
      )}
    </>
  )
}

function OutcomeMessage({ m }: { m: Message }) {
  const r = useRequest(m)
  if (!r) return <Fallback m={m} />
  const title = r.status === "declined" ? "Request declined" : r.status === "reused" ? "Existing key reused" : r.granted && r.narrower && r.granted.scopes === r.narrower.scopes ? "Approved, narrower" : "Approved"
  return (
    <Msg m={m} title={<>{title}, <span className="type-id">{r.id}</span></>} aside={<StatusBadge status={r.status} />}>
      <OutcomeBody r={r} m={m} />
    </Msg>
  )
}

function EmergencyGranted({ m }: { m: Message }) {
  const r = useRequest(m)
  const { state } = useStore()
  if (!r || !r.granted) return <Fallback m={m} />
  const told = [...adminsOf(r.tool), "#security-review"]
  return (
    <Msg m={m} title={<>Emergency key, <span className="type-id">{r.id}</span></>} aside={<><TierBadge tier={r.tier} /><StatusBadge status={r.status} /></>}>
      <p>Key <KeyRef id={r.issuedKeyId} /> ends <span className="type-id" title={r.expiresAt.slice(0, 10)}>{ago(state, r.expiresAt)} {clockOf(r.expiresAt)}</span>. It cannot be renewed.</p>
      <CanList grant={r.granted} />
      {r.granted.cannot && <p className="text-muted-foreground">Cannot: {r.granted.cannot}</p>}
      <p className="text-muted-foreground">Told: {told.join(", ")}.</p>
      <p className="text-muted-foreground">Reviewed by <PersonName name={r.security} className="text-foreground" /> on the next working day.</p>
    </Msg>
  )
}

function EmergencyNotice({ m }: { m: Message }) {
  const { state, dispatch } = useStore()
  const k = state.keys.find((x) => x.id === m.keyIds?.[0])
  const canOff = !!k && allowed(state, { type: "turn_off_key", keyId: k.id })
  return (
    <Msg m={m} title="Emergency key in use" aside={k && <StatusBadge status={k.status} />}>
      <p>{m.text}</p>
      {canOff && k && (
        <Button variant="destructive" onClick={() => dispatch({ type: "turn_off_key", keyId: k.id })}>
          Turn off now
        </Button>
      )}
    </Msg>
  )
}

function OwnerAsk({ m }: { m: Message }) {
  const { state, dispatch } = useStore()
  const r = useRequest(m)
  if (!r) return <Fallback m={m} />
  const open = isOpen(state, m)
  return (
    <Msg m={m} title={<>Add a service to a key, <span className="type-id">{r.id}</span></>} aside={<StatusBadge status={r.status} who={open ? undefined : r.waitingOn || undefined} />}>
      <p>{m.text}</p>
      {open ? (
        <>
          <p className="text-muted-foreground">
            Please answer in time: the target is {r.targetTime}. If you do not, it goes to <PersonName name={r.toolAdmin} className="text-foreground" /> as a new-key request.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => dispatch({ type: "owner_reply", requestId: r.id, accept: true })}>Add the service</Button>
            <Button variant="outline" onClick={() => dispatch({ type: "owner_reply", requestId: r.id, accept: false })}>No, send a new-key request</Button>
          </div>
        </>
      ) : (
        <p className="text-muted-foreground">{r.status === "reused" ? "You agreed. No new key was made." : "This is answered."}</p>
      )}
    </Msg>
  )
}

function DecisionCard({ m }: { m: Message }) {
  const { state, dispatch } = useStore()
  const [declining, setDeclining] = useState(false)
  const [choice, setChoice] = useState("")
  const [error, setError] = useState("")
  const r = useRequest(m)
  if (!r) return <Fallback m={m} />
  const open = isOpen(state, m)
  const reasons = declineReasons(state, r)
  const canNarrower = !!r.narrower && allowed(state, { type: "approve", requestId: r.id, grant: "narrower" })
  const decline = () => {
    const pick = reasons[Number(choice)]
    if (choice === "" || !pick) return setError("Choose a reason. The requester sees it.")
    dispatch({ type: "decline", requestId: r.id, reason: pick.reason, nextStep: pick.nextStep })
  }
  return (
    <Msg m={m} title={<><PersonName name={r.requester} /> asks for a {r.tool} key</>} aside={<TierBadge tier={r.tier} long />}>
      <div className="space-y-1">
        <CanList grant={r.asked} />
        <p className="text-muted-foreground">Target: {r.target}. Time: {r.asked.duration}.</p>
      </div>
      <p>{r.tierReason}</p>
      {r.narrower && open && (
        <div>
          <p><span className="type-label">Narrower, suggested:</span> {r.narrower.title ?? r.narrower.sentence}</p>
          {r.narrower.cannot && <p className="text-muted-foreground">Cannot: {r.narrower.cannot}</p>}
          <p className="text-muted-foreground">{narrowerReason(r.target)}</p>
        </div>
      )}
      {open && !declining && (
        <div className="flex flex-wrap gap-2">
          {canNarrower && <Button onClick={() => dispatch({ type: "approve", requestId: r.id, grant: "narrower" })}>Approve narrower</Button>}
          <Button variant={canNarrower ? "outline" : "default"} onClick={() => dispatch({ type: "approve", requestId: r.id, grant: "asked" })}>Approve as asked</Button>
          <Button variant="outline" onClick={() => setDeclining(true)}>Decline with a reason</Button>
          <Button asChild variant="ghost"><Link href={`/approvals?id=${r.id}`}>Open in Approvals</Link></Button>
        </div>
      )}
      {open && declining && (
        <fieldset className="space-y-2">
          <legend className="type-label mb-1">Why decline?</legend>
          <RadioGroup value={choice} onValueChange={(v) => { setChoice(v); setError("") }} aria-invalid={!!error} aria-describedby={error ? `dec-${m.id}` : undefined}>
            {reasons.map((x, i) => (
              <div key={x.reason} className="flex items-start gap-2">
                <RadioGroupItem id={`dec-${m.id}-${i}`} value={String(i)} className="mt-0.5" />
                <Label htmlFor={`dec-${m.id}-${i}`} className="block font-normal">{x.reason}<span className="type-meta block text-muted-foreground">{x.nextStep}</span></Label>
              </div>
            ))}
          </RadioGroup>
          {error && <p id={`dec-${m.id}`} role="alert" className="type-meta text-bad">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="destructive" onClick={decline}>Decline and tell {r.requester}</Button>
            <Button variant="ghost" onClick={() => { setDeclining(false); setError("") }}>Back</Button>
          </div>
        </fieldset>
      )}
      {!open && (
        <p className="flex flex-wrap items-baseline gap-x-2 text-muted-foreground">
          {r.status === "declined" ? <>Declined. Reason: {r.declineReason}.</> : <>Answered. <StatusBadge status={r.status} who={r.waitingOn || undefined} /></>}
        </p>
      )}
    </Msg>
  )
}

function ReviewCard({ m }: { m: Message }) {
  const { state, dispatch } = useStore()
  const r = useRequest(m)
  if (!r) return <Fallback m={m} />
  const open = isOpen(state, m)
  const canMark = allowed(state, { type: "mark_reviewed", requestId: r.id })
  return (
    <Msg m={m} title={<>Emergency review, <span className="type-id">{r.id}</span></>} aside={<StatusBadge status={r.status} who={r.status === "emergency_ended" ? r.waitingOn : undefined} />}>
      <p>{m.text}</p>
      {open && canMark && <Button onClick={() => dispatch({ type: "mark_reviewed", requestId: r.id })}>Mark reviewed</Button>}
      {open && !canMark && <p className="text-bad">This review cannot close yet. Key <KeyRef id={r.relatedKey} /> has no owner. Give it one in Keys first.</p>}
    </Msg>
  )
}

function ClaimMessage({ m }: { m: Message }) {
  const { state } = useStore()
  const open = isOpen(state, m)
  return (
    <Msg m={m} title="Keys need an owner">
      <p>{m.text}</p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {open ? <Button asChild variant="outline"><Link href="/claims">Open in Claims</Link></Button> : <span className="text-muted-foreground">Answered in Claims.</span>}
      </div>
    </Msg>
  )
}

const InfoMessage = ({ m }: { m: Message }) => (
  <Msg m={m} title="Update">
    <p>{m.text}</p>
  </Msg>
)

/** One component per MessageKind. Each renders live from the request or key it points to. */
const views: Record<Message["kind"], (p: { m: Message }) => React.ReactNode> = {
  status: StatusMessage,
  outcome: OutcomeMessage,
  decision_card: DecisionCard,
  owner_ask: OwnerAsk,
  emergency_granted: EmergencyGranted,
  emergency_notice: EmergencyNotice,
  review_card: ReviewCard,
  claim: ClaimMessage,
  info: InfoMessage,
}

export function MessageView({ m }: { m: Message }) {
  const View = views[m.kind]
  return <View m={m} />
}
