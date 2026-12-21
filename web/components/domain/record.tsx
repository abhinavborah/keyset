import { targetText } from "@/components/chat/rules"
import { StatusBadge, TierBadge } from "./badges"
import { LedgerList, LedgerRow } from "./ledger"
import { PersonName } from "./people"
import { ScopeList } from "./scope"
import { When } from "./when"
import type { AccessRequest, HistoryEvent, KeyRecord } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Steps depend on the path: emergency, reuse, or the normal tool admin (and security) route. */
export function stepsFor(r: AccessRequest): { steps: string[]; at: number; failed?: boolean } {
  const s = r.status
  if (s === "with_oncall_admin" || s === "emergency_live" || s === "emergency_ended" || s === "reviewed") {
    // An emergency that asks for admin power waits first for the on-call admin.
    const admin = r.tier === "Emergency plus admin approval"
    const base = { with_oncall_admin: 0, emergency_live: 1, emergency_ended: 2, reviewed: 3 }[s]
    return { steps: ["Asked", ...(admin ? ["On-call admin"] : []), "Key live", "Security review", "Reviewed"], at: base + (admin ? 1 : 0) }
  }
  if (s === "with_key_owner" || s === "reused") return { steps: ["Asked", "Key owner", "Done"], at: s === "reused" ? 2 : 1 }
  // Tier 1 has no decider: the key is ready at once.
  if (r.tier === "1" && s === "ready") return { steps: ["Asked", "Approved at once", "Key ready"], at: 2 }
  const steps = ["Asked", "Tool admin", ...(r.tier === "3" ? ["Security"] : []), "Key ready"]
  if (s === "declined") return { steps: [...steps.slice(0, -1), "Declined"], at: steps.length - 1, failed: true }
  return { steps, at: s === "ready" ? steps.length - 1 : s === "with_security" ? 2 : 1 }
}

/** One hairline with a tick per stage. The current stage is in ink, the rest muted. Times in mono. */
export function StatusTracker({ request }: { request: AccessRequest }) {
  const { steps, at, failed } = stepsFor(request)
  const time = (i: number) => (i === 0 ? request.submittedAt : i === at ? request.stageSince : "")
  return (
    <div className="space-y-2">
      <ol className="grid border-t" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }} aria-label="Progress">
        {steps.map((label, i) => (
          <li key={label} className="relative min-w-0 pt-2 pr-1" aria-current={i === at ? "step" : undefined}>
            <span aria-hidden className={cn("motion-state absolute -top-[3px] left-0 h-[5px] w-px", i <= at ? (failed && i === at ? "bg-bad" : "bg-foreground") : "bg-input")} />
            <p className={cn("motion-state type-meta truncate", i === at ? (failed ? "type-label text-bad" : "type-label text-foreground") : "text-muted-foreground")}>{label}</p>
            {time(i) && <p className="truncate text-muted-foreground"><When iso={time(i)} /></p>}
          </li>
        ))}
      </ol>
      {request.waitingOn && request.targetTime && <p className="type-meta text-muted-foreground">Target: {targetText(request.tier, request.targetTime)}</p>}
    </div>
  )
}

/** Newest first. Time in the ledger gutter. */
export function HistoryList({ events }: { events: HistoryEvent[] }) {
  if (!events.length) return <p className="text-muted-foreground">No history yet.</p>
  return (
    <LedgerList>
      {[...events].reverse().map((e, i) => (
        <LedgerRow key={i} gutter={<When iso={e.at} />}>
          <p>{e.text}</p>
          <p className="type-meta text-muted-foreground">{e.actor}</p>
        </LedgerRow>
      ))}
    </LedgerList>
  )
}

/** The facts of one key. Labels sit in the ledger gutter. */
export function KeyFacts({ keyRecord: k }: { keyRecord: KeyRecord }) {
  const rows: [string, React.ReactNode][] = [
    ["Tool", k.tool],
    ["Status", <StatusBadge key="s" status={k.status} />],
    ["Tier", <TierBadge key="t" tier={k.tier} long />],
    ["Owner", <PersonName key="o" name={k.owner} empty="No owner" emptyAlert />],
    ["Fallback", <PersonName key="f" name={k.fallbackOwner} />],
    ["Purpose", k.purpose || <span className="text-muted-foreground">No purpose on record</span>],
    ["Can do", <ScopeList key="sc" scopes={k.scopes} sensitivity={k.sensitivity} />],
    ["Target", k.target],
    ["Env", k.environment],
    ["Created", <span key="c">{k.createdBy}, <When iso={k.createdAt} exact /></span>],
    ["Last used", k.lastUsedAt ? <When key="l" iso={k.lastUsedAt} exact /> : "Not used yet"],
    ["Expires", k.expiresAt ? <When key="e" iso={k.expiresAt} exact /> : "No end date"],
  ]
  return (
    <LedgerList>
      {rows.map(([label, value]) => (
        <LedgerRow key={label} gutter={label}>
          <div className="break-words">{value}</div>
        </LedgerRow>
      ))}
    </LedgerList>
  )
}
