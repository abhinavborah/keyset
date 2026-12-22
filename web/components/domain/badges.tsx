import { Siren } from "lucide-react"

import type { KeyStatus, RequestStatus, Tier } from "@/lib/types"
import { cn } from "@/lib/utils"

/** A full-round tag. A dot or an icon and words, so colour never works alone. */
function Tag({ tone, dot = true, children, className }: { tone: string; dot?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("type-tag sheen inline-flex h-[22px] shrink-0 items-center gap-[5px] rounded-full pr-2 pl-[7px] whitespace-nowrap", !dot && "pl-2", tone, className)}>
      {dot && <i aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

const tierMeta: Record<Tier, [string, string, string]> = {
  "1": ["Tier 1", "low risk", "bg-t1-bg text-t1"],
  "2": ["Tier 2", "medium risk", "bg-t2-bg text-t2"],
  "3": ["Tier 3", "high risk", "bg-t3-bg text-t3"],
  Emergency: ["Emergency", "", "bg-t3-bg text-t3 ring-1 ring-inset ring-t3/40"],
  "Emergency plus admin approval": ["Emergency", "admin scope", "bg-t3-bg text-t3 ring-1 ring-inset ring-t3/40"],
}

/** long adds the risk words, for example "Tier 3, high risk". */
export function TierBadge({ tier, long }: { tier: Tier; long?: boolean }) {
  const [label, extra, tone] = tierMeta[tier]
  const emergency = tier.startsWith("Emergency")
  return (
    <Tag tone={tone} dot={!emergency}>
      {emergency && <Siren aria-hidden size={12} strokeWidth={1.75} />}
      {long && extra ? `${label}, ${extra}` : label}
    </Tag>
  )
}

const statusMeta: Record<RequestStatus | KeyStatus | "key_ended", [string, string]> = {
  with_tool_admin: ["With tool admin", "bg-wait-bg text-wait"],
  with_security: ["With security", "bg-wait-bg text-wait"],
  with_key_owner: ["With key owner", "bg-wait-bg text-wait"],
  with_oncall_admin: ["With on-call admin", "bg-wait-bg text-wait"],
  ready: ["Key ready", "bg-ok-bg text-ok"],
  reused: ["Existing key reused", "bg-ok-bg text-ok"],
  declined: ["Declined", "bg-bad-bg text-bad"],
  emergency_live: ["Emergency key live", "bg-wait-bg text-wait"],
  emergency_ended: ["Emergency ended, review due", "bg-bad-bg text-bad"],
  reviewed: ["Reviewed", "bg-ok-bg text-ok"],
  active: ["Active", "bg-ok-bg text-ok"],
  paused: ["Paused", "bg-wait-bg text-wait"],
  key_ended: ["Key ended", "bg-muted text-muted-foreground"],
  off: ["Turned off", "bg-muted text-muted-foreground"],
  expired: ["Expired", "bg-muted text-muted-foreground"],
}

/** A request that issued a key follows that key: once the key is off or expired the request says "Key ended". */
export function requestStatus(r: { status: RequestStatus; issuedKeyId?: string }, keys: { id: string; status: KeyStatus }[]): RequestStatus | "key_ended" {
  const k = r.issuedKeyId ? keys.find((x) => x.id === r.issuedKeyId) : undefined
  return k && (k.status === "off" || k.status === "expired") && (r.status === "ready" || r.status === "reused") ? "key_ended" : r.status
}

/** A pill with a dot. Pass who (the person it waits on) to append their name. */
export function StatusBadge({ status, who }: { status: RequestStatus | KeyStatus | "key_ended"; who?: string }) {
  const [label, tone] = statusMeta[status]
  return <Tag tone={tone}>{who ? `${label}, ${who}` : label}</Tag>
}

export function RiskMark({ risk }: { risk: string }) {
  return <Tag tone="bg-t3-bg text-t3" dot={false}>{risk}</Tag>
}
