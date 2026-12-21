import type { KeyStatus, RequestStatus, Tier } from "@/lib/types"
import { cn } from "@/lib/utils"

// Colour is never the only signal: every chip carries its words.
function Chip({ tone, children, className }: { tone: string; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex h-5 shrink-0 items-center gap-1.5 rounded-chip px-1.5 type-meta type-label whitespace-nowrap", tone, className)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  )
}

const tierMeta: Record<Tier, [string, string]> = {
  "1": ["Tier 1, low risk", "bg-t1-bg text-t1"],
  "2": ["Tier 2, medium risk", "bg-t2-bg text-t2"],
  "3": ["Tier 3, high risk", "bg-t3-bg text-t3"],
  Emergency: ["Emergency key", "bg-em-bg text-em"],
  "Emergency plus admin approval": ["Emergency, admin scope", "bg-em-bg text-em"],
}

export function TierBadge({ tier, short }: { tier: Tier; short?: boolean }) {
  const [label, tone] = tierMeta[tier]
  return <Chip tone={tone}>{short ? label.split(",")[0] : label}</Chip>
}

const statusMeta: Record<RequestStatus | KeyStatus, [string, string]> = {
  with_tool_admin: ["With tool admin", "bg-wait-bg text-wait"],
  with_security: ["With security", "bg-wait-bg text-wait"],
  with_key_owner: ["With key owner", "bg-wait-bg text-wait"],
  with_oncall_admin: ["With on-call admin", "bg-wait-bg text-wait"],
  ready: ["Key ready", "bg-ok-bg text-ok"],
  reused: ["Existing key reused", "bg-ok-bg text-ok"],
  declined: ["Declined", "bg-bad-bg text-bad"],
  emergency_live: ["Emergency key live", "bg-em-bg text-em"],
  emergency_ended: ["Emergency ended, review due", "bg-t2-bg text-t2"],
  reviewed: ["Reviewed", "bg-ok-bg text-ok"],
  active: ["Active", "bg-ok-bg text-ok"],
  paused: ["Paused", "bg-t2-bg text-t2"],
  off: ["Turned off", "bg-t1-bg text-t1"],
  expired: ["Expired", "bg-t1-bg text-t1"],
}

export function StatusBadge({ status }: { status: RequestStatus | KeyStatus }) {
  const [label, tone] = statusMeta[status]
  return <Chip tone={tone}>{label}</Chip>
}

export function RiskMark({ risk }: { risk: string }) {
  return <Chip tone="bg-t3-bg text-t3">{risk}</Chip>
}
