"use client"
import { StatusBadge, TierBadge } from "./badges"
import { LedgerList, LedgerRow } from "./ledger"
import { PersonName } from "./people"
import { ScopeList } from "./scope"
import { ago, useStore } from "@/lib/store"
import type { AccessRequest, HistoryEvent, KeyRecord } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Steps depend on the path: emergency, reuse, or the normal tool admin (and security) route. */
function stepsFor(r: AccessRequest): { steps: string[]; at: number; failed?: boolean } {
  const s = r.status
  if (s === "with_oncall_admin" || s === "emergency_live" || s === "emergency_ended" || s === "reviewed") {
    return { steps: ["Asked", "Key live", "Security review", "Reviewed"], at: { with_oncall_admin: 0, emergency_live: 1, emergency_ended: 2, reviewed: 3 }[s] }
  }
  if (s === "with_key_owner" || s === "reused") return { steps: ["Asked", "Key owner", "Done"], at: s === "reused" ? 2 : 1 }
  const steps = ["Asked", "Tool admin", ...(r.tier === "3" ? ["Security"] : []), "Key ready"]
  if (s === "declined") return { steps: [...steps.slice(0, -1), "Declined"], at: steps.length - 1, failed: true }
  return { steps, at: s === "ready" ? steps.length - 1 : s === "with_security" ? 2 : 1 }
}

/** One hairline with a tick per stage. The current stage is in ink, the rest muted. Times in mono. */
export function StatusTracker({ request }: { request: AccessRequest }) {
  const { state } = useStore()
  const { steps, at, failed } = stepsFor(request)
  const time = (i: number) => (i === 0 ? request.submittedAt : i === at ? request.stageSince : "")
  return (
    <div className="space-y-2">
      <ol className="grid border-t" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }} aria-label="Progress">
        {steps.map((label, i) => (
          <li key={label} className="relative min-w-0 pt-2 pr-1" aria-current={i === at ? "step" : undefined}>
            <span aria-hidden className={cn("motion-state absolute -top-[3px] left-0 h-[5px] w-px", i <= at ? (failed && i === at ? "bg-bad" : "bg-foreground") : "bg-input")} />
            <p className={cn("motion-state type-meta truncate", i === at ? (failed ? "type-label text-bad" : "type-label text-foreground") : "text-muted-foreground")}>{label}</p>
            {time(i) && <p className="type-id truncate text-muted-foreground">{ago(state, time(i))}</p>}
          </li>
        ))}
      </ol>
      {request.waitingOn && (
        <p className="type-meta text-muted-foreground">
          Waiting on <PersonName name={request.waitingOn} className="type-label text-foreground" />
          {request.targetTime && <>, target <span className="type-id">{ago(state, request.targetTime)}</span></>}
        </p>
      )}
    </div>
  )
}

/** Newest first. Time in the ledger gutter. */
export function HistoryList({ events }: { events: HistoryEvent[] }) {
  const { state } = useStore()
  if (!events.length) return <p className="text-muted-foreground">No history yet.</p>
  return (
    <LedgerList>
      {[...events].reverse().map((e, i) => (
        <LedgerRow key={i} gutter={ago(state, e.at)}>
          <p>{e.text}</p>
          <p className="type-meta text-muted-foreground">{e.actor}</p>
        </LedgerRow>
      ))}
    </LedgerList>
  )
}

/** The facts of one key. Labels sit in the ledger gutter. */
export function KeyFacts({ keyRecord: k }: { keyRecord: KeyRecord }) {
  const { state } = useStore()
  const rows: [string, React.ReactNode][] = [
    ["Tool", k.tool],
    ["Status", <StatusBadge key="s" status={k.status} />],
    ["Tier", <TierBadge key="t" tier={k.tier} long />],
    ["Owner", <PersonName key="o" name={k.owner} empty="No owner" emptyAlert />],
    ["Fallback", <PersonName key="f" name={k.fallbackOwner} />],
    ["Purpose", k.purpose || <span className="text-muted-foreground">No purpose on record</span>],
    ["Can do", <ScopeList key="sc" scopes={k.scopes} />],
    ["Target", k.target],
    ["Env", k.environment],
    ["Created", <span key="c">{k.createdBy}, <span className="type-id">{ago(state, k.createdAt)}</span></span>],
    ["Last used", k.lastUsedAt ? <span key="l" className="type-id">{ago(state, k.lastUsedAt)}</span> : "Never"],
    ["Expires", k.expiresAt ? <span key="e" className="type-id">{ago(state, k.expiresAt)}</span> : "No end date"],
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
