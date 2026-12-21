import type { KeyStatus, RequestStatus, Tier } from "@/lib/types"
import { cn } from "@/lib/utils"

// Tier is a tag with words. Status is plain text. Colour never works alone.
function Tag({ tone, children, className }: { tone: string; children: React.ReactNode; className?: string }) {
  return <span className={cn("type-meta type-label inline-flex h-5 shrink-0 items-center rounded-chip px-1.5 whitespace-nowrap", tone, className)}>{children}</span>
}

const tierMeta: Record<Tier, [string, string, string]> = {
  "1": ["Tier 1", "low risk", "bg-t1-bg text-t1"],
  "2": ["Tier 2", "medium risk", "bg-t2-bg text-t2"],
  "3": ["Tier 3", "high risk", "bg-t3-bg text-t3"],
  Emergency: ["Emergency", "", "bg-em-bg text-em"],
  "Emergency plus admin approval": ["Emergency", "admin scope", "bg-em-bg text-em"],
}

/** long adds the risk words, for example "Tier 3, high risk". */
export function TierBadge({ tier, long }: { tier: Tier; long?: boolean }) {
  const [label, extra, tone] = tierMeta[tier]
  return <Tag tone={tone}>{long && extra ? `${label}, ${extra}` : label}</Tag>
}

const statusMeta: Record<RequestStatus | KeyStatus, [string, string]> = {
  with_tool_admin: ["With tool admin", "text-wait"],
  with_security: ["With security", "text-wait"],
  with_key_owner: ["With key owner", "text-wait"],
  with_oncall_admin: ["With on-call admin", "text-wait"],
  ready: ["Key ready", "text-ok"],
  reused: ["Existing key reused", "text-ok"],
  declined: ["Declined", "text-bad"],
  emergency_live: ["Emergency key live", "text-wait"],
  emergency_ended: ["Emergency ended, review due", "text-bad"],
  reviewed: ["Reviewed", "text-ok"],
  active: ["Active", "text-ok"],
  paused: ["Paused", "text-wait"],
  off: ["Turned off", "text-muted-foreground"],
  expired: ["Expired", "text-muted-foreground"],
}

/** Plain text. Pass who (the person it waits on) to append their name. */
export function StatusBadge({ status, who }: { status: RequestStatus | KeyStatus; who?: string }) {
  const [label, tone] = statusMeta[status]
  return <span className={cn("type-label whitespace-nowrap", tone)}>{who ? `${label}, ${who}` : label}</span>
}

export function RiskMark({ risk }: { risk: string }) {
  return <Tag tone="bg-t3-bg text-t3">{risk}</Tag>
}
