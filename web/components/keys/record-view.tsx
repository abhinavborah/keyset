"use client"
import { useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Bot, CalendarClock, ChevronLeft, Clock, Link2, Pause, PenLine, Power, Server, Target, TriangleAlert, UserMinus, UserPlus, UserRound, UserX, Users, ShieldCheck } from "lucide-react"
import { allowed, tierWhy } from "./model"
import { problemsOf, problemTitle, type Problem } from "./problems"
import { RenewBlock } from "./renew-block"
import { SetOwnerDialog } from "./set-owner-dialog"
import { TurnOffDialog } from "./turn-off-dialog"
import { StatusBadge, TierBadge, RiskMark } from "@/components/domain/badges"
import { CheckList } from "@/components/domain/check-list"
import { KeyRef, PersonName } from "@/components/domain/people"
import { PersonAvatar } from "@/components/domain/person"
import { EmptyState, PageBody } from "@/components/domain/page"
import { ToolLogo } from "@/components/domain/tool-logo"
import { When } from "@/components/domain/when"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { canDo, people, rolesOf, scopeText, useStore, waitingOn } from "@/lib/store"
import type { AppState, KeyRecord } from "@/lib/types"

const card = "rounded-xl border bg-card shadow-card"
const PROBLEM_ICON = { owner: UserX, left: UserMinus, depends: Link2, paused: Pause } as const

/** Someone who may set an owner on this key, a tool admin first. Null when nobody can. */
function whoCanSetOwner(state: AppState, k: KeyRecord): string | null {
  const target = people.find((p) => p.status === "active")?.name
  if (!target) return null
  const ok = people.filter((p) => p.status === "active" && allowed({ ...state, viewer: p.name }, { type: "set_owner", keyId: k.id, owner: target }))
  return (ok.find((p) => rolesOf(p.name).toolAdminOf.includes(k.tool)) ?? ok[0])?.name ?? null
}

const envLabel = (e: string) => (/^non/i.test(e) ? "Non-production" : /^prod/i.test(e) ? "Production" : e)

function Detail({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 py-2">
      <span aria-hidden className="mt-0.5 text-muted-foreground [&_svg]:size-[15px]">{icon}</span>
      <div className="min-w-0">
        <p className="type-meta text-muted-foreground">{label}</p>
        <div className="break-words">{children}</div>
      </div>
    </li>
  )
}

function Warning({ k, problems, canOwn, fixer, onOwner, onViewAs }: { k: KeyRecord; problems: Problem[]; canOwn: boolean; fixer: string | null; onOwner: () => void; onViewAs: (n: string) => void }) {
  const needsOwner = !k.owner
  return (
    <section aria-label="Needs attention" data-tour="rec-warning" className={`${card} mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 p-5`}>
      <div className="min-w-0 flex-1 basis-80">
        <h2 className="type-label flex items-center gap-2"><TriangleAlert aria-hidden size={16} strokeWidth={1.75} className="shrink-0 text-bad" />{problemTitle(k)}</h2>
        <ul className="mt-2.5 space-y-1.5">
          {problems.map((p) => {
            const Icon = PROBLEM_ICON[p.id]
            return <li key={p.id} className="flex items-start gap-2.5 text-muted-foreground"><Icon aria-hidden size={15} strokeWidth={1.75} className="mt-[3px] shrink-0" /><span>{p.text}</span></li>
          })}
        </ul>
      </div>
      {needsOwner && canOwn && <Button onClick={onOwner}><UserPlus aria-hidden />Set owner</Button>}
      {needsOwner && !canOwn && fixer && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-2"><PersonAvatar name={fixer} size={28} /><span><span className="type-label block">{fixer}</span><span className="type-meta block text-muted-foreground">can set an owner</span></span></span>
          <Button variant="outline" onClick={() => onViewAs(fixer)}>View as {fixer}</Button>
        </div>
      )}
    </section>
  )
}

export function RecordView() {
  const { state, dispatch } = useStore()
  const id = useSearchParams().get("id") ?? ""
  const k = state.keys.find((x) => x.id === id)
  const [confirm, setConfirm] = useState(false)
  const [ownerOpen, setOwnerOpen] = useState(false)

  if (!k) {
    return (
      <PageBody>
        <EmptyState
          art="key"
          level="h1"
          title={id ? `No key with the id ${id}` : "No key id given"}
          description={id ? "The id may be mistyped, or the key is not in this list." : "Open a key from the Keys page."}
          action={<Button asChild variant="outline"><Link href="/keys">Back to all keys</Link></Button>}
        />
      </PageBody>
    )
  }

  const claimOpen = waitingOn(state, state.viewer).claims.some((c) => c.id === k.id)
  const off = canDo(state, { type: "turn_off_key", keyId: k.id })
  const on = canDo(state, { type: "turn_on_key", keyId: k.id })
  const canOwn = people.some((p) => allowed(state, { type: "set_owner", keyId: k.id, owner: p.name }))
  const ended = k.status === "off" || k.status === "expired"
  const problems = problemsOf(k)
  const unowned = !k.owner && k.status === "active"
  const dups = [...state.keys.filter((o) => o.id === k.duplicateOf), ...state.keys.filter((o) => o.duplicateOf === k.id)]
  const items = scopeText(k.scopes)
  const can = items.map((s) => (s.risk && !(k.sensitivity === "public" && s.risk === "sensitive data") ? <span key={s.text}>{s.text} <RiskMark risk={s.risk} /></span> : s.text))
  const chips = k.scopes.split(";").map((s) => s.trim()).filter((s) => s && !items.some((i) => i.text === s))
  const offLabel = unowned ? "Pause key for 14 days" : "Turn off key"
  // The request that made this key: who approved it, and each decision in the history.
  const req = state.requests.find((r) => r.issuedKeyId === k.id)
  const approvers = req ? req.decidedBy.filter((n) => n !== req.requester) : []
  const decisions = req ? req.history.filter((e) => approvers.includes(e.actor)) : []
  const history = [...decisions, ...k.history].sort((a, b) => a.at.localeCompare(b.at)).reverse()

  return (
    <PageBody>
      <Link href="/keys" className="motion-state type-meta -ml-2 mb-1 inline-flex min-h-11 items-center gap-0.5 rounded-control px-2 text-muted-foreground hover:text-primary md:min-h-8">
        <ChevronLeft aria-hidden size={15} strokeWidth={1.75} />All keys
      </Link>
      <header data-tour="rec-head" className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
        <div className="flex min-w-0 items-start gap-4">
          <ToolLogo tool={k.tool} size={48} />
          <div className="min-w-0">
            <h1 className="type-title break-words">{k.name}</h1>
            <p className="type-meta mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-muted-foreground">
              <span>{k.tool}, {k.id}</span>
              <StatusBadge status={k.status} />
              <TierBadge tier={k.tier} />
              {k.expiresAt && <span className="flex items-center gap-1 text-foreground"><CalendarClock aria-hidden size={14} strokeWidth={1.75} />{ended ? "Ended" : "Ends"} <When iso={ended && k.graceUntil ? k.graceUntil : k.expiresAt} exact />{ended && k.graceUntil && k.graceUntil !== k.expiresAt && <span className="text-muted-foreground">(end date <When iso={k.expiresAt} exact />, then 7 days of grace)</span>}</span>}
            </p>
            <p className={`type-read mt-2 max-w-[62ch] ${k.purpose ? "text-muted-foreground" : "text-noowner"}`}>{k.purpose || "No purpose on record"}</p>
          </div>
        </div>
        {!ended && (
          <div className="flex max-w-xs flex-col items-end gap-1.5 max-md:max-w-none max-md:items-start">
            <div className="flex flex-wrap items-center gap-2 md:justify-end" role="group" aria-label="Actions" data-tour="rec-actions">
              {claimOpen && (!k.purpose || !k.expiresAt) && <Button asChild variant="outline"><Link href="/claims">Answer the claim</Link></Button>}
              {canOwn && !!k.owner && <Button variant="outline" onClick={() => setOwnerOpen(true)}><UserPlus aria-hidden />Change owner</Button>}
              {on.ok && <Button variant="outline" onClick={() => dispatch({ type: "turn_on_key", keyId: k.id })}>Turn key back on</Button>}
              {off.ok ? (
                <Button variant="destructive" onClick={() => setConfirm(true)}><Power aria-hidden />{offLabel}</Button>
              ) : (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={0} className="inline-flex rounded-control focus-visible:outline-2 focus-visible:outline-ring">
                      <Button variant="destructive" disabled className="pointer-events-none"><Power aria-hidden />{offLabel}</Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>{off.reason}</TooltipContent>
                </Tooltip>
              )}
            </div>
            {!off.ok && <p className="type-meta text-muted-foreground md:text-right" role="status">{off.reason}</p>}
          </div>
        )}
      </header>

      {problems.length > 0 && (
        <Warning k={k} problems={problems} canOwn={canOwn} fixer={whoCanSetOwner(state, k)} onOwner={() => setOwnerOpen(true)} onViewAs={(person) => dispatch({ type: "view_as", person })} />
      )}

      <RenewBlock k={k} />

      <div className="mb-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section aria-label="What it can do" data-tour="rec-can" className={`${card} p-5`}>
          <h2 className="type-label mb-3">What it can do</h2>
          <CheckList can={can} />
          {chips.length > 0 && <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Permissions">
            {chips.map((c) => <li key={c} className="type-code rounded-chip bg-muted px-2 py-0.5 text-muted-foreground">{c}</li>)}
          </ul>}
          <div className="mt-4 border-t pt-4">
            <h3 className="type-meta text-muted-foreground">Why this risk level</h3>
            <p className="mt-0.5">{tierWhy(k)}</p>
          </div>
        </section>

        <section aria-label="Details" data-tour="rec-details" className={`${card} p-5`}>
          <h2 className="type-label mb-1">Details</h2>
          <ul>
            <Detail icon={<UserRound />} label="Owner"><PersonName name={k.owner} avatar size={20} empty="No owner" emptyAlert /></Detail>
            <Detail icon={<Users />} label="Fallback owner"><PersonName name={k.fallbackOwner} avatar size={20} empty="None on record" /></Detail>
            <Detail icon={<PenLine />} label="Made by"><PersonName name={k.createdBy} avatar size={20} empty="Unknown" /><p className="type-meta text-muted-foreground">Made <When iso={k.createdAt} /></p></Detail>
            {req && (
              <Detail icon={<ShieldCheck />} label="Approved by">
                {approvers.length === 0 ? "Approved at once, no one had to decide" : (
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {approvers.map((n, i) => <span key={n} className="flex items-center gap-x-2">{i > 0 && <span className="text-muted-foreground">then</span>}<PersonName name={n} avatar size={20} /></span>)}
                  </span>
                )}
                <p className="type-meta text-muted-foreground">Request <Link className="type-id text-primary hover:underline" href={`/approvals?id=${encodeURIComponent(req.id)}`}>{req.id}</Link></p>
              </Detail>
            )}
            <Detail icon={<Clock />} label="Last used">{k.lastUsedAt ? <When iso={k.lastUsedAt} /> : "Not used yet"}</Detail>
            <Detail icon={<CalendarClock />} label="Ends">{k.expiresAt ? <When iso={k.expiresAt} /> : "No end date"}</Detail>
            <Detail icon={<Server />} label="Environment">{envLabel(k.environment)}</Detail>
            <Detail icon={<Target />} label="Target">{k.target}</Detail>
            {dups.length > 0 && <Detail icon={<Link2 />} label="Duplicates">{dups.map((d) => <p key={d.id}><KeyRef id={d.id} name={d.name} /></p>)}</Detail>}
          </ul>
        </section>
      </div>

      <section aria-label="History" data-tour="rec-history" className={`${card} p-5`}>
        <h2 className="type-label mb-4">History <span className="type-id text-muted-foreground">{history.length}</span></h2>
        {history.length === 0 ? (
          <p className="text-muted-foreground">No history yet.</p>
        ) : (
          <ol>
            {history.map((e, i) => (
              <li key={i} className="relative flex gap-3 pb-5 last:pb-0">
                {i < history.length - 1 && <span aria-hidden className="absolute top-8 bottom-0 left-[13px] w-px bg-border" />}
                {e.actor === "Keybot"
                  ? <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"><Bot size={15} strokeWidth={1.75} /></span>
                  : <PersonAvatar name={e.actor} size={28} />}
                <div className="min-w-0 pt-0.5">
                  <p>{e.text}</p>
                  <p className="type-meta text-muted-foreground">{e.actor}, <When iso={e.at} /></p>
                </div>
              </li>
            ))}
          </ol>
        )}
        {history.length === 1 && <p className="type-meta mt-4 border-t pt-3 text-muted-foreground">This is the only event on record for this key.</p>}
      </section>

      <TurnOffDialog keyRecord={k} open={confirm} onOpenChange={setConfirm} />
      <SetOwnerDialog keyRecord={k} open={ownerOpen} onOpenChange={setOwnerOpen} />
    </PageBody>
  )
}
