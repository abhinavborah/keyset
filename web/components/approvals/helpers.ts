import type { AccessRequest, AppState, RequestStatus } from "@/lib/types"

export const DECIDING: RequestStatus[] = ["with_tool_admin", "with_security", "with_oncall_admin"]
export const DONE: RequestStatus[] = ["ready", "reused", "declined", "reviewed"]

/** Same test the core applies, so the screen never offers what the core would refuse. */
export const canDecide = (s: AppState, r: AccessRequest) => DECIDING.includes(r.status) && r.waitingOn === s.viewer && s.viewer !== r.requester

/** Whole hours from one mock-clock time to a later one. */
export const hoursBetween = (later: string, earlier: string) =>
  Math.max(0, Math.floor((Date.parse(`${later.slice(0, 19)}Z`) - Date.parse(`${earlier.slice(0, 19)}Z`)) / 36e5))

export const span = (h: number) => (h < 1 ? "under 1 h" : h < 24 ? `${h} h` : `${Math.floor(h / 24)} d ${h % 24} h`)
