import { reduce } from "../../lib/core/reducer.ts"
import { daysBetween } from "../../lib/core/time.ts"
import { isEmergency, tierReason } from "../../lib/core/rules.ts"
import { splitScopes } from "../../lib/core/catalog.ts"
import { ago } from "../../lib/core/state.ts"
import type { Action, AppState, KeyRecord } from "../../lib/types.ts"

export const UNUSED_DAYS = 180

/** Ask the core: the reducer returns the same state when it refuses an action. Screens offer only what passes. */
export const allowed = (state: AppState, action: Action) => reduce(state, action) !== state

/** Days with no use. A key nobody has used counts from the day it was made. */
export const unusedDays = (state: AppState, k: KeyRecord) => daysBetween(state.now, k.lastUsedAt || k.createdAt)

/** A key that works or is paused. Turned off and expired keys are history. */
export const isLive = (k: KeyRecord) => k.status === "active" || k.status === "paused"
/** When the key was last used, in words. A key nobody has used yet says so. */
export const lastUsedText = (state: AppState, k: KeyRecord) => (k.lastUsedAt ? ago(state, k.lastUsedAt) : "Not used yet")

/** "Used yesterday", "Unused for 40 days" or "Not used yet". */
export function usedSentence(state: AppState, k: KeyRecord): string {
  if (!k.lastUsedAt) return "Not used yet"
  const d = unusedDays(state, k)
  return d <= 1 ? `Used ${ago(state, k.lastUsedAt)}` : `Unused for ${d} days`
}

export const isDuplicate = (state: AppState, k: KeyRecord) => !!k.duplicateOf || state.keys.some((o) => o.duplicateOf === k.id)

/** The problem chips count live keys, like the headline. Ended keys have their own chip. */
const liveOnly = (t: (s: AppState, k: KeyRecord) => boolean) => (s: AppState, k: KeyRecord) => isLive(k) && t(s, k)

export const QUICK = [
  { id: "noowner", label: "No owner", test: liveOnly((_s, k) => !k.owner) },
  { id: "nopurpose", label: "No purpose", test: liveOnly((_s, k) => !k.purpose.trim()) },
  { id: "left", label: "Creator left", test: liveOnly((_s, k) => k.creatorStatus === "left") },
  { id: "unused", label: `Unused over ${UNUSED_DAYS} days`, test: liveOnly((s, k) => unusedDays(s, k) > UNUSED_DAYS) },
  { id: "depends", label: "Something depends on it", test: liveOnly((_s, k) => !!k.dependsOn) },
  { id: "dup", label: "Duplicate", test: liveOnly(isDuplicate) },
  { id: "ended", label: "Ended", test: (_s: AppState, k: KeyRecord) => !isLive(k) },
] as const
export type QuickId = (typeof QUICK)[number]["id"]

/** For example "today", "5 days ago", "in 30 days". */
export function when(state: AppState, iso: string): string {
  const n = daysBetween(state.now, iso)
  return n === 0 ? "today" : n === 1 ? "yesterday" : n > 0 ? `${n} days ago` : `in ${-n} days`
}

export const tierWhy = (k: KeyRecord) =>
  tierReason({ scopes: splitScopes(k.scopes), accessLevel: k.accessLevel, sensitivity: k.sensitivity, orgWide: k.orgWide, emergency: isEmergency(k.tier) }, k.tier)

export const tierRank = (k: KeyRecord) => (k.tier === "1" ? 1 : k.tier === "2" ? 2 : k.tier === "3" ? 3 : 4)

/** The Keys headline: live keys with no owner or no purpose, out of all live keys. */
export function gapCount(keys: KeyRecord[]) {
  const live = keys.filter(isLive)
  return { live, gaps: live.filter((k) => !k.owner || !k.purpose.trim()).length }
}
