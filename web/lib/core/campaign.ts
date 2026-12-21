// Claims with no answer (rules 17 to 20). A key with no owner whose claim nobody answers in 30 days is paused, or goes up when it is in use.
// A clock jump can pass several dates. Each one is applied on its own date, so the history and the messages show that date.
import type { AppState, KeyRecord } from "../types.ts"
import { adminsOf, securityFor, securityPeople } from "./data.ts"
import { claimUp, inUse, isHere } from "./lifecycle.ts"
import { logKey, post, setKey, type Note } from "./ops.ts"
import { addDays, dayText } from "./time.ts"

export const CLAIM_DAYS = 30
export const PAUSE_DAYS = 14
/** Other workers read this exact line for the chat cards. */
export const PAUSE_LOG = "No answer in 30 days. Paused for 14 days, then turned off."

/** A paused key with no owner turns off after 14 days. One copy of the step, used by the clock and by this rule. */
export const offAfterPause = (s: AppState, k: KeyRecord): AppState => setKey(s, logKey(s, { ...k, status: "off" }, "Keybot", "Paused for 14 days with no owner. Turned off."))

type Event = { date: string; id: string; kind: "limit" | "off" }

/** The next thing that is due for a key at or before `now`, or null. */
function dueFor(k: KeyRecord, now: string): Event | null {
  if (k.status === "paused" && k.claim === "no_answer" && k.pausedAt && addDays(k.pausedAt, PAUSE_DAYS) <= now) return { date: addDays(k.pausedAt, PAUSE_DAYS), id: k.id, kind: "off" }
  const open = k.claim === "waiting" || k.claim === "escalated"
  // Only a key with no owner. A claim from a handover has its own limit.
  if (k.status === "active" && !k.owner && open && k.claimWith && k.claimSince && addDays(k.claimSince, CLAIM_DAYS) <= now) return { date: addDays(k.claimSince, CLAIM_DAYS), id: k.id, kind: "limit" }
  return null
}

/** The date the next claim reaches its 30 day limit, after now. "" when no claim waits for one. */
export function nextClaimLimit(s: AppState): string {
  const dates = s.keys
    .filter((k) => k.status === "active" && !k.owner && (k.claim === "waiting" || k.claim === "escalated") && k.claimWith && k.claimSince)
    .map((k) => addDays(k.claimSince, CLAIM_DAYS))
    .filter((d) => d > s.now)
    .sort()
  return dates[0] ?? ""
}

/** One message to each person, with all their keys of the event. */
function notesFor(pairs: [string, KeyRecord][], text: (list: string, n: number) => string, kind: Note["kind"], s: AppState): Note[] {
  const by = new Map<string, KeyRecord[]>()
  for (const [to, k] of pairs) if (to && isHere(s, to)) by.set(to, [...(by.get(to) ?? []).filter((x) => x.id !== k.id), k])
  return [...by].map(([to, keys]) => ({ to, kind, text: text(keys.map((k) => `${k.id} ${k.name}`).join(", "), keys.length), keyIds: keys.map((k) => k.id) }))
}
const admin = (k: KeyRecord) => adminsOf(k.tool)[0] ?? securityFor("", [])

/** Apply every event of one date. `final` is the clock after the jump, for the year in dates. */
function applyDay(out: AppState, date: string, events: Event[], final: string): AppState {
  let s: AppState = { ...out, now: date }
  const paused: KeyRecord[] = []
  const gone: KeyRecord[] = []
  const up: KeyRecord[] = []
  const to = new Map<string, string>()
  for (const e of events.sort((a, b) => (a.id < b.id ? -1 : 1))) {
    const k = s.keys.find((x) => x.id === e.id)!
    if (e.kind === "off") {
      s = offAfterPause(s, k)
      gone.push(k)
    } else if (!inUse(s, k)) {
      s = setKey(s, logKey(s, { ...k, status: "paused", pausedAt: date, claim: "no_answer", claimSince: "", claimDue: "" }, "Keybot", PAUSE_LOG))
      paused.push(k)
    } else {
      // In use or depended on: never paused. The claim goes one step up, and stays open until someone answers.
      const next = security(k.claimWith) ? "" : claimUp(k.tool, k.claimWith)
      s = setKey(s, logKey(s, { ...k, claimSince: "", ...(next ? { claim: "escalated" as const, claimWith: next } : {}) }, "Keybot", `No answer in 30 days. The key is in use or something depends on it, so it stays on.${next ? ` Claim sent to ${next}.` : ""}`))
      up.push(k)
      to.set(k.id, next)
    }
  }
  const offOn = dayText(final, addDays(date, PAUSE_DAYS))
  const one = (n: number, a: string, b: string) => (n === 1 ? a : b)
  const notes: Note[] = [
    ...notesFor(paused.flatMap((k) => [[k.claimWith, k], [admin(k), k]] as [string, KeyRecord][]), (l, n) => `Nobody answered in 30 days about ${l}. ${one(n, "It is", "They are")} paused. ${one(n, "It turns", "They turn")} off on ${offOn} unless someone turns ${one(n, "it", "them")} back on.`, "info", s),
    ...notesFor(gone.flatMap((k) => [[k.claimWith, k], [admin(k), k]] as [string, KeyRecord][]), (l, n) => `${l} ${one(n, "was", "were")} paused after 30 days with no answer. ${one(n, "It is", "They are")} now turned off, on ${dayText(final, date)}.`, "info", s),
    ...notesFor(up.filter((k) => to.get(k.id)).map((k) => [to.get(k.id)!, k] as [string, KeyRecord]), (l, n) => `Nobody answered in 30 days about ${l}. ${one(n, "It is", "They are")} in use or something depends on ${one(n, "it", "them")}, so ${one(n, "it stays", "they stay")} on. Keep ${one(n, "it", "them")}, find an owner, or turn ${one(n, "it", "them")} off.`, "claim", s),
    // Security is told of each key that was not paused. Where the claim went to security, that card is the message.
    ...notesFor(up.map((k) => [securityFor("", [k.claimWith, to.get(k.id) ?? ""]), k] as [string, KeyRecord]).filter(([p, k]) => p && !security(to.get(k.id) ?? "")), (l, n) => `Nobody answered in 30 days about ${l}. ${one(n, "It is", "They are")} in use or something depends on ${one(n, "it", "them")}, so ${one(n, "it was", "they were")} not paused. The claim went one step up.`, "info", s),
  ]
  return { ...post(s, notes), now: final }
}
const security = (name: string) => securityPeople.includes(name)

/** Everything the 30 day rule passed during a clock jump, oldest date first. */
export function runCampaign(s: AppState): AppState {
  let out = s
  for (;;) {
    const due = out.keys.map((k) => dueFor(k, s.now)).filter((e): e is Event => e !== null)
    if (due.length === 0) return out
    const date = due.map((e) => e.date).sort()[0]
    out = applyDay(out, date, due.filter((e) => e.date === date), s.now)
  }
}
