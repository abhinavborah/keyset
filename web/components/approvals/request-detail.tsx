"use client"
import { DecisionDetail } from "./decision-detail"
import { EMERGENCY_STATES, EmergencyDetail } from "./emergency"
import type { AccessRequest } from "@/lib/types"

/** One request, in the right pane. Emergency requests have their own layout; the rest share one. */
export function RequestDetail({ r }: { r: AccessRequest }) {
  return EMERGENCY_STATES.includes(r.status) ? <EmergencyDetail r={r} /> : <DecisionDetail r={r} />
}
