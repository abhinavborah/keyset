"use client"
import { StatusBadge, TierBadge } from "./badges"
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

/** Where a request is, who acts now, and the target time. */
export function StatusTracker({ request }: { request: AccessRequest }) {
  const { state } = useStore()
  const { steps, at, failed } = stepsFor(request)
  const done = at === steps.length - 1 && !failed
  return (
    <div className="space-y-2">
      <ol className="flex gap-1" aria-label="Progress">
        {steps.map((label, i) => (
          <li key={label} className="min-w-0 flex-1" aria-current={i === at ? "step" : undefined}>
            <div className={cn("h-1 rounded-full", i < at || (i === at && done) ? "bg-primary" : i === at ? (failed ? "bg-bad" : "bg-primary/50") : "bg-border")} />
            <p className={cn("mt-1 truncate type-meta", i === at ? "type-label text-foreground" : "text-muted-foreground")}>{label}</p>
          </li>
        ))}
      </ol>
      <p className="type-meta text-muted-foreground">
        {request.waitingOn ? (
          <>
            Waiting on <PersonName name={request.waitingOn} className="type-label text-foreground" />
            {request.targetTime && <>, target {ago(state, request.targetTime)}</>}
          </>
        ) : (
          <StatusBadge status={request.status} />
        )}
      </p>
    </div>
  )
}

/** Newest first. */
export function HistoryList({ events }: { events: HistoryEvent[] }) {
  const { state } = useStore()
  if (!events.length) return <p className="text-muted-foreground">No history yet.</p>
  return (
    <ol className="space-y-2.5 border-l pl-3">
      {[...events].reverse().map((e, i) => (
        <li key={i} className="relative">
          <span aria-hidden className="absolute top-1.5 -left-[16.5px] size-1.5 rounded-full bg-border ring-2 ring-background" />
          <p>{e.text}</p>
          <p className="type-meta text-muted-foreground">{e.actor}, {ago(state, e.at)}</p>
        </li>
      ))}
    </ol>
  )
}

/** The facts of one key as a two-column list. */
export function KeyFacts({ keyRecord: k }: { keyRecord: KeyRecord }) {
  const { state } = useStore()
  const rows: [string, React.ReactNode][] = [
    ["Tool", k.tool],
    ["Status", <StatusBadge key="s" status={k.status} />],
    ["Tier", <TierBadge key="t" tier={k.tier} />],
    ["Owner", <PersonName key="o" name={k.owner} empty="No owner" />],
    ["Fallback owner", <PersonName key="f" name={k.fallbackOwner} />],
    ["Purpose", k.purpose || <span className="text-muted-foreground">No purpose</span>],
    ["Can do", <ScopeList key="sc" scopes={k.scopes} />],
    ["Target", k.target],
    ["Environment", k.environment],
    ["Created", `${k.createdBy}, ${ago(state, k.createdAt)}`],
    ["Last used", k.lastUsedAt ? ago(state, k.lastUsedAt) : "Never"],
    ["Expires", k.expiresAt ? ago(state, k.expiresAt) : "No end date"],
  ]
  return (
    <dl className="divide-y">
      {rows.map(([label, value]) => (
        <div key={label} className="grid grid-cols-[7rem_1fr] gap-3 py-2 sm:grid-cols-[9rem_1fr]">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="min-w-0 break-words">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
