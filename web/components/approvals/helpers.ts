import { declineReasons } from "@/lib/core/state"
import { TARGET_HOURS } from "@/lib/core/rules"
import { addHours, nextWorkingDay, parseIso } from "@/lib/core/time"
import type { AccessRequest, AppState, RequestStatus } from "@/lib/types"

/** Whole hours from one mock-clock time to a later one. */
export const hoursBetween = (later: string, earlier: string) =>
  Math.max(0, Math.floor((Date.parse(`${later.slice(0, 19)}Z`) - Date.parse(`${earlier.slice(0, 19)}Z`)) / 36e5))

export const span = (h: number) => (h < 1 ? "under 1 h" : h < 24 ? `${h} h` : `${Math.floor(h / 24)} d ${h % 24} h`)

export const DECIDING: RequestStatus[] = ["with_tool_admin", "with_security", "with_oncall_admin"]
export const DONE: RequestStatus[] = ["ready", "reused", "declined", "reviewed"]

/** Same test the core applies, so the screen never offers what the core would refuse. */
export const canDecide = (s: AppState, r: AccessRequest) => DECIDING.includes(r.status) && r.waitingOn === s.viewer && s.viewer !== r.requester

/** When the current stage is due. Same rule as the core: the tier target, a day for a key owner, the next working day for a review. */
export function dueAt(r: AccessRequest): string {
  if (r.status === "emergency_live") return r.expiresAt
  if (r.status === "emergency_ended") return nextWorkingDay(r.stageSince)
  return addHours(r.stageSince, r.status === "with_key_owner" ? TARGET_HOURS["2"] : TARGET_HOURS[r.tier])
}

/** Minutes from the mock clock to a time. Negative when it has passed. */
export const minutesTo = (now: string, iso: string) => Math.round((parseIso(iso).getTime() - parseIso(now).getTime()) / 6e4)

/** "3 h 10 min" for a number of minutes. */
export function spanMin(m: number): string {
  const a = Math.abs(m)
  if (a < 60) return `${a} min`
  if (a < 48 * 60) return a % 60 ? `${Math.floor(a / 60)} h ${a % 60} min` : `${Math.floor(a / 60)} h`
  return `${Math.floor(a / 1440)} d`
}

/** Short label for a list row: "8 h left", or "Over target by 2 h". */
export function leftLabel(now: string, r: AccessRequest): string {
  const m = minutesTo(now, dueAt(r))
  return m >= 0 ? `${spanMin(m)} left` : `Over target by ${spanMin(m)}`
}

/** A time on the mock clock in words: "today at 13:00", "tomorrow at 09:00", "Tue at 09:00". */
export function atText(now: string, iso: string): string {
  const time = iso.slice(11, 16)
  const days = Math.round((Date.parse(`${iso.slice(0, 10)}T00:00:00Z`) - Date.parse(`${now.slice(0, 10)}T00:00:00Z`)) / 864e5)
  const day = days === 0 ? "today" : days === 1 ? "tomorrow" : days > 1 && days < 7 ? parseIso(iso).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }) : iso.slice(0, 10)
  return time ? `${day} at ${time}` : day
}

/** Decline choices. After the key owner said no, "A key already does this" goes last and sends the requester to the existing key, not back to the owner. */
export function reasonsFor(s: AppState, r: AccessRequest) {
  const base = declineReasons(s, r)
  if (!r.history.some((e) => e.text.includes("said no"))) return base
  const dup = (x: { reason: string }) => x.reason === "A key already does this"
  return [...base.filter((x) => !dup(x)), ...base.filter(dup).map((x) => ({ ...x, nextStep: "Your request for a new key is declined. Ask again with a different purpose, or use the existing key." }))]
}
