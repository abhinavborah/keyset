"use client"
import { Check, KeyRound } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { atText, DECIDING, dueAt, reasonsFor } from "@/components/approvals/helpers"
import { shownGrant } from "@/components/approvals/title"
import { ConfirmWide } from "./confirm-wide"
import { allowed, clockOf, isOpen } from "./rules"
import { StatusBadge, TierBadge } from "@/components/domain/badges"
import { CheckList } from "@/components/domain/check-list"
import { KeyIdentity } from "@/components/domain/key-identity"
import { KeyRef, PersonName } from "@/components/domain/people"
import { Stepper } from "@/components/domain/stepper"
import { ToolLogo } from "@/components/domain/tool-logo"
import { Button } from "./touch"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { actionsForScopes } from "@/lib/core/catalog.ts"
import { adminsOf } from "@/lib/core/data.ts"
import { narrowerReason } from "@/lib/core/rules.ts"
import { RenewActions, useFocusResult } from "@/components/keys/renew-actions"
import { cardAnswer } from "@/lib/core/cards.ts"
import { dayText } from "@/lib/core/time.ts"
import { handoverLine } from "@/components/keys/renew-block"
import { ago, canDo, scopeText, useStore } from "@/lib/store"
import type { Action, Grant, KeyRecord, Message } from "@/lib/types"

/** Keybot's avatar tile, shared by every bot message. */
export function BotAvatar({ size = 26 }: { size?: number }) {
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-control night" style={{ width: size, height: size }}>
      <KeyRound size={size * 0.55} strokeWidth={1.75} />
    </span>
  )
}

/** A message in the thread: avatar, name, APP tag, time, one line of text, then an optional card. */
export function Bubble({ time, text, children }: { time: React.ReactNode; text?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="enter flex gap-3">
      <BotAvatar size={36} />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2">
          <span className="type-label">Keybot</span>
          <span className="type-tag rounded-chip bg-muted px-1.5 text-muted-foreground">APP</span>
          <span className="type-meta text-muted-foreground">{time}</span>
        </p>
        {text && <p className="mt-0.5">{text}</p>}
        {children}
      </div>
    </div>
  )
}

const Panel = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <div className={`mt-2 overflow-hidden rounded-xl border bg-card shadow-card ${className}`}>{children}</div>
)
const Body = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <div className={`space-y-3 p-4 ${className}`}>{children}</div>

function Msg({ m, text, children }: { m: Message; text?: React.ReactNode; children?: React.ReactNode }) {
  const { state } = useStore()
  const day = ago(state, m.at.slice(0, 10))
  return <Bubble time={<>{clockOf(m.at)}{day !== "today" && <span title={dayText(state.now, m.at)}>, {day}</span>}</>} text={text}>{children}</Bubble>
}

const useRequest = (m: Message) => {
  const { state } = useStore()
  return state.requests.find((r) => r.id === m.requestId)
}

const canOf = (g: Grant) => g.can.map((c) => (c.risk ? <span key={c.text}>{c.text} <span className="type-meta text-t3">({c.risk})</span></span> : c.text))
const grantList = (g: Grant) => <CheckList can={canOf(g)} cannot={g.cannot ? [g.cannot] : []} />

const Fallback = ({ m }: { m: Message }) => <Msg m={m} text={m.text} />

function StatusMessage({ m }: { m: Message }) {
  const r = useRequest(m)
  const { state } = useStore()
  if (!r) return <Fallback m={m} />
  // Only the newest status message of a request carries the live stepper.
  const latest = state.messages.findLast((x) => x.kind === "status" && x.requestId === r.id)?.id === m.id
  return (
    // The stepper below shows the due time. A second "Target: usually under ..." beside it would say the same thing twice.
    <Msg m={m} text={latest && DECIDING.includes(r.status) ? m.text.replace(/ Target: [^.]*\.$/, "") : m.text}>
      <Panel>
        <Body>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <ToolLogo tool={r.tool} size={28} />
            <span className="type-label">Request {r.id}, {r.tool}</span>
            <span className="ml-auto flex flex-wrap gap-1.5"><TierBadge tier={r.tier} /><StatusBadge status={r.status} who={r.waitingOn || undefined} /></span>
          </div>
          {latest && <Stepper request={r} />}
        </Body>
      </Panel>
    </Msg>
  )
}

function OutcomeMessage({ m }: { m: Message }) {
  const { state, dispatch } = useStore()
  const r = useRequest(m)
  if (!r) return <Fallback m={m} />
  const narrower = !!r.granted && !!r.narrower && r.granted.scopes === r.narrower.scopes
  const title = r.status === "declined" ? "Request declined" : r.status === "reused" ? "Existing key reused" : narrower ? "Approved, narrower" : "Approved"
  return (
    <Msg m={m} text={m.text}>
      <Panel>
        <Body>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <ToolLogo tool={r.tool} size={28} />
            <span className="type-section">{title}</span>
            <span className="type-meta text-muted-foreground">{r.id}</span>
            <span className="ml-auto"><StatusBadge status={r.status} /></span>
          </div>
          {r.status === "declined" ? (
            <>
              <p>Reason: {r.declineReason}</p>
              <p className="text-muted-foreground">Next step: {r.declineNextStep}</p>
              {r.requester === state.viewer && (
                <Button variant="outline" onClick={() => dispatch({ type: "set_draft", draft: { requester: r.requester, tool: r.tool, actionIds: actionsForScopes(r.tool, r.asked.scopes).map((c) => c.id), target: r.target, purpose: r.purpose, duration: r.duration, fallbackOwner: r.fallbackOwner, productionDown: r.productionDown, incidentLink: r.incidentLink, newKeyReason: "" } })}>Edit and send again</Button>
              )}
            </>
          ) : r.status === "reused" ? null : (
            <>
              <p>{narrower ? "You got less than you asked for." : "You got what you asked for."} {r.issuedKeyId && <>Key <KeyRef id={r.issuedKeyId} /> is yours.</>}</p>
              {narrower && <p className="text-muted-foreground">{narrowerReason(r.target)}</p>}
              {r.granted && grantList(r.granted)}
            </>
          )}
        </Body>
      </Panel>
    </Msg>
  )
}

function EmergencyGranted({ m }: { m: Message }) {
  const r = useRequest(m)
  const { state } = useStore()
  if (!r || !r.granted) return <Fallback m={m} />
  const told = [...adminsOf(r.tool), "#security-review"]
  return (
    <Msg m={m} text={m.text}>
      <Panel>
        <Body>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <ToolLogo tool={r.tool} size={28} />
            <span className="type-section">Emergency key</span>
            <span className="type-meta text-muted-foreground">{r.id}</span>
            <span className="ml-auto flex gap-1.5"><TierBadge tier={r.tier} /><StatusBadge status={r.status} /></span>
          </div>
          <p>Key <KeyRef id={r.issuedKeyId} /> ends {ago(state, r.expiresAt)}, <span title={dayText(state.now, r.expiresAt)}>at {clockOf(r.expiresAt)}</span>.</p>
          {grantList(r.granted)}
          <p className="text-muted-foreground">Told: {told.join(", ")}.</p>
          <p className="text-muted-foreground">Reviewed by <PersonName name={r.security} className="text-foreground" /> on the next working day.</p>
        </Body>
      </Panel>
    </Msg>
  )
}

function EmergencyNotice({ m }: { m: Message }) {
  const { state, dispatch } = useStore()
  const k = state.keys.find((x) => x.id === m.keyIds?.[0])
  const off = k ? canDo(state, { type: "turn_off_key", keyId: k.id }) : null
  return (
    <Msg m={m} text={m.text}>
      {k && (
        <Panel>
          <Body className="flex flex-wrap items-center gap-3">
            <KeyIdentity keyRecord={k} />
            <StatusBadge status={k.status} />
            {off?.ok && <Button className="ml-auto" variant="destructive" onClick={() => dispatch({ type: "turn_off_key", keyId: k.id })}>Turn off now</Button>}
          </Body>
        </Panel>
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
    <Msg m={m} text={m.text}>
      <Panel>
        <Body>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <ToolLogo tool={r.tool} size={28} />
            <span className="type-section">Add a service to a key</span>
            <span className="type-meta text-muted-foreground">{r.id}</span>
            <span className="ml-auto"><StatusBadge status={r.status} who={open ? undefined : r.waitingOn || undefined} /></span>
          </div>
          {open ? (
            <>
              <p className="text-muted-foreground">Please answer by {atText(state.now, dueAt(r))}. If you do not, it goes to <PersonName name={r.toolAdmin} className="text-foreground" /> as a new-key request.</p>
              <div className="flex flex-wrap gap-2">
                <Button onClick={() => dispatch({ type: "owner_reply", requestId: r.id, accept: true })}><Check aria-hidden />Add the service</Button>
                <Button variant="outline" onClick={() => dispatch({ type: "owner_reply", requestId: r.id, accept: false })}>No, send a new-key request</Button>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">{r.status === "reused" ? "You agreed. No new key was made." : "This is answered."}</p>
          )}
        </Body>
      </Panel>
    </Msg>
  )
}

function DecisionCard({ m }: { m: Message }) {
  const { state, dispatch } = useStore()
  const [declining, setDeclining] = useState(false)
  const [choice, setChoice] = useState("")
  const [error, setError] = useState("")
  const [confirm, setConfirm] = useState(false)
  const r = useRequest(m)
  if (!r) return <Fallback m={m} />
  const open = isOpen(state, m)
  // After the tool admin chose the narrower grant, a wider one would only go back to that admin.
  const wider = r.status === "with_security" && r.toolAdminApproved === "narrower"
  const decideLine = r.toolAdminApproved && r.status === "with_security"
    ? `${r.toolAdmin} approved ${r.toolAdminApproved === "narrower" ? "the narrower grant" : "as asked"}. You decide last.`
    : r.status === "with_tool_admin" && r.tier === "3" ? "You decide, then security." : "You decide."
  const reasons = reasonsFor(state, r)
  const canNarrower = !!r.narrower && allowed(state, { type: "approve", requestId: r.id, grant: "narrower" })
  const decline = () => {
    const pick = reasons[Number(choice)]
    if (choice === "" || !pick) return setError("Choose a reason. The requester sees it.")
    dispatch({ type: "decline", requestId: r.id, reason: pick.reason, nextStep: pick.nextStep })
  }
  const shown = open && r.narrower ? r.narrower : r.asked
  return (
    <Msg m={m} text={<><PersonName name={r.requester} /> asks for a {r.tool} key. {open ? decideLine : ""}</>}>
      <Panel>
        <div className="flex items-start gap-3 p-4">
          <ToolLogo tool={r.tool} size={36} />
          <div className="min-w-0 flex-1">
            <h3 className="type-section [overflow-wrap:anywhere]">{shownGrant(r.asked).title ?? r.asked.sentence}</h3>
            <p className="break-words text-muted-foreground [overflow-wrap:anywhere]">Target {r.target}, {r.asked.duration}</p>
          </div>
          <TierBadge tier={r.tier} />
        </div>
        {open && (
          <div className="space-y-3 border-t bg-muted/50 p-4">
            <p className="type-label">{r.narrower ? `Suggested: ${shownGrant(r.narrower).title ?? r.narrower.sentence}` : "As asked"}</p>
            {r.narrower && <p className="type-meta text-muted-foreground">{narrowerReason(r.target)}</p>}
            {grantList(shown)}
            <p className="type-meta text-muted-foreground">{r.tierReason}</p>
          </div>
        )}
        {open && !declining && (
          <div className="flex flex-wrap items-center gap-2 border-t p-4">
            {canNarrower && <Button variant="approve" onClick={() => dispatch({ type: "approve", requestId: r.id, grant: "narrower" })}><Check aria-hidden />Approve narrower</Button>}
            {!wider && <Button variant={canNarrower ? "outline" : "approve"} onClick={() => (r.narrower && r.tier === "3" ? setConfirm(true) : dispatch({ type: "approve", requestId: r.id, grant: "asked" }))}>{canNarrower ? "Approve as asked" : <><Check aria-hidden />Approve as asked</>}</Button>}
            <Button variant="destructive" onClick={() => setDeclining(true)}>Decline</Button>
            <Button asChild variant="ghost" className="ml-auto"><Link href={`/approvals?id=${r.id}`}>Details</Link></Button>
          </div>
        )}
        {open && wider && !declining && <p className="type-meta px-4 pb-4 text-muted-foreground">A wider grant must go back to {r.toolAdmin}.</p>}
        {open && declining && (
          <fieldset className="space-y-2 border-t p-4">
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
          <div className="space-y-1 border-t p-4">
            <p className="flex flex-wrap items-center gap-2"><StatusBadge status={r.status} who={r.waitingOn || undefined} /></p>
            {r.status === "declined" && <p className="text-muted-foreground">Reason: {r.declineReason}</p>}
          </div>
        )}
      </Panel>
      <ConfirmWide open={confirm} onOpenChange={setConfirm} asked={r.asked} onConfirm={() => { setConfirm(false); dispatch({ type: "approve", requestId: r.id, grant: "asked" }) }} />
    </Msg>
  )
}

function ReviewCard({ m }: { m: Message }) {
  const { state, dispatch } = useStore()
  const r = useRequest(m)
  if (!r) return <Fallback m={m} />
  const open = isOpen(state, m)
  const mark = canDo(state, { type: "mark_reviewed", requestId: r.id })
  return (
    <Msg m={m} text={m.text}>
      <Panel>
        <Body>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <ToolLogo tool={r.tool} size={28} />
            <span className="type-section">Emergency review</span>
            <span className="type-meta text-muted-foreground">{r.id}</span>
            <span className="ml-auto"><StatusBadge status={r.status} who={r.status === "emergency_ended" ? r.waitingOn : undefined} /></span>
          </div>
          {open && mark.ok && <Button onClick={() => dispatch({ type: "mark_reviewed", requestId: r.id })}><Check aria-hidden />Mark reviewed</Button>}
          {open && !mark.ok && <p className="text-bad">{mark.reason}</p>}
        </Body>
      </Panel>
    </Msg>
  )
}

/** The days a kept key may live. Matches the claim action. */
const KEEP_DAYS = ["90", "30"] as const

function KeepPopover({ k, disabled }: { k: KeyRecord; disabled: boolean }) {
  const { dispatch } = useStore()
  const [open, setOpen] = useState(false)
  const [purpose, setPurpose] = useState(k.purpose)
  const [days, setDays] = useState<(typeof KEEP_DAYS)[number]>("90")
  const [touched, setTouched] = useState(false)
  const missing = touched && !purpose.trim()
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!purpose.trim()) return document.getElementById(`keep-${k.id}`)?.focus()
    dispatch({ type: "claim_keep", keyId: k.id, purpose: purpose.trim(), expiresInDays: Number(days) as 30 | 90 })
    setOpen(false)
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild><Button variant="outline" disabled={disabled}>Keep</Button></PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <form noValidate onSubmit={submit} className="space-y-3">
          <p className="type-label">Keep {k.name}</p>
          <div className="space-y-1.5">
            <Label htmlFor={`keep-${k.id}`}>What is it for?</Label>
            <Textarea id={`keep-${k.id}`} rows={2} aria-invalid={missing} aria-describedby={missing ? `keep-${k.id}-err` : undefined} value={purpose} onChange={(e) => setPurpose(e.target.value)} />
            {missing && <p id={`keep-${k.id}-err`} role="alert" className="type-meta text-bad">Say what the key is for.</p>}
          </div>
          <fieldset className="space-y-1.5">
            <legend className="type-label mb-1">Keep it for</legend>
            <RadioGroup value={days} onValueChange={(v) => setDays(v as typeof days)}>
              {KEEP_DAYS.map((d) => (
                <div key={d} className="flex items-center gap-2"><RadioGroupItem id={`keep-${k.id}-${d}`} value={d} /><Label htmlFor={`keep-${k.id}-${d}`} className="font-normal">{d} days</Label></div>
              ))}
            </RadioGroup>
          </fieldset>
          <Button type="submit" className="w-full">Keep this key</Button>
        </form>
      </PopoverContent>
    </Popover>
  )
}

function ClaimRow({ k, m }: { k: KeyRecord; m: Message }) {
  const { state, dispatch } = useStore()
  const pending = (k.claim === "waiting" || k.claim === "escalated") && k.claimWith === state.viewer
  const off = canDo(state, { type: "turn_off_key", keyId: k.id })
  const notMine = canDo(state, { type: "claim_not_mine", keyId: k.id })
  const keep = canDo(state, { type: "claim_keep", keyId: k.id, purpose: "check", expiresInDays: 90 } as Action)
  const refusal = [off, notMine, keep].find((x) => !x.ok)
  const last = cardAnswer(state, m, k.id)
  const result = useFocusResult<HTMLParagraphElement>(pending)
  return (
    <li className="p-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-48">
          <KeyIdentity keyRecord={k} />
          <p className="type-meta mt-1 text-muted-foreground">Last used {ago(state, k.lastUsedAt)}</p>
          {pending && handoverLine(k, state) && <p className="type-meta mt-1">{handoverLine(k, state)}</p>}
        </div>
        {pending ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="destructive" disabled={!off.ok} onClick={() => dispatch({ type: "turn_off_key", keyId: k.id })}>Turn off</Button>
            <KeepPopover k={k} disabled={!keep.ok} />
            <Button variant="ghost" disabled={!notMine.ok} onClick={() => dispatch({ type: "claim_not_mine", keyId: k.id })}>Not mine</Button>
          </div>
        ) : (
          <p ref={result} tabIndex={-1} className="flex items-center gap-2 text-muted-foreground outline-none"><StatusBadge status={k.status} />{last}</p>
        )}
      </div>
      {pending && refusal && !refusal.ok && <p className="type-meta mt-2 text-muted-foreground">{refusal.reason}</p>}
    </li>
  )
}

function ClaimMessage({ m }: { m: Message }) {
  const { state } = useStore()
  const keys = (m.keyIds ?? []).map((id) => state.keys.find((k) => k.id === id)).filter((k): k is KeyRecord => !!k)
  return (
    <Msg m={m} text={m.text}>
      {keys.length > 0 && (
        <Panel>
          <ul className="divide-y">{keys.map((k) => <ClaimRow key={k.id} k={k} m={m} />)}</ul>
        </Panel>
      )}
    </Msg>
  )
}

/** Reminder card for the owner, renewal card for the tool admin. It renders live from the key. */
function RenewalMessage({ m }: { m: Message }) {
  const { state } = useStore()
  const k = state.keys.find((x) => x.id === m.keyIds?.[0])
  const open = isOpen(state, m)
  const result = useFocusResult<HTMLParagraphElement>(open)
  if (!k) return <Fallback m={m} />
  const items = scopeText(k.scopes).map((s) => s.text)
  const can = items.length > 2 ? `${items.slice(0, 2).join(", ")} and ${items.length - 2} more` : items.join(", ")
  const last = cardAnswer(state, m, k.id)
  const asking = k.renewal === "with_admin" && k.renewalBy
  return (
    <Msg m={m} text={m.text}>
      <Panel>
        <Body>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <KeyIdentity keyRecord={k} />
            <span className="ml-auto"><StatusBadge status={k.status} /></span>
          </div>
          <ul className="type-meta space-y-0.5 text-muted-foreground">
            {can && <li>Can: {can}</li>}
            <li>Last used {k.lastUsedAt ? ago(state, k.lastUsedAt) : "never"}</li>
            {k.expiresAt && <li>{k.status === "active" ? (k.graceUntil ? "Ended on" : "Ends on") : "Ended on"} {dayText(state.now, k.expiresAt)}{k.graceUntil && k.status === "active" ? `. It still works until ${dayText(state.now, k.graceUntil)}.` : ""}</li>}
            {asking && <li><PersonName name={k.renewalBy} /> asks to renew it.</li>}
          </ul>
          {handoverLine(k, state) && <p>{handoverLine(k, state)}</p>}
          {open ? <RenewActions k={k} /> : <p ref={result} tabIndex={-1} className="flex items-start gap-2 text-muted-foreground outline-none"><Check aria-hidden size={16} strokeWidth={1.75} className="mt-0.5 shrink-0 text-ok" />{last || "This is answered."}</p>}
        </Body>
      </Panel>
    </Msg>
  )
}

const InfoMessage = ({ m }: { m: Message }) => <Msg m={m} text={m.text} />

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
  renewal: RenewalMessage,
  info: InfoMessage,
}

export function MessageView({ m }: { m: Message }) {
  const View = views[m.kind]
  return <View m={m} />
}
