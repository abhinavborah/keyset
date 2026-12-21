import type { AccessRequest } from "../types.ts"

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
  // A decline stops the path at the step that declined: later steps never acted, so they are not shown.
  if (s === "declined") {
    const last = r.tier === "3" && r.toolAdminApproved ? 2 : 1
    return { steps: steps.slice(0, last + 1), at: last, failed: true }
  }
  return { steps, at: s === "ready" ? steps.length - 1 : s === "with_security" ? 2 : 1 }
}
