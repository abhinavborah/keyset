import type { AccessRequest, AppState, KeyRecord, Message } from "../types.ts"
import { decidersFor } from "./data.ts"

export type Note = Omit<Message, "id" | "at">

export const post = (s: AppState, notes: Note[]): AppState => ({ ...s, messages: [...s.messages, ...notes.map((m, i) => ({ ...m, id: `M-${s.messages.length + i + 1}`, at: s.now }))] })
export const logReq = (s: AppState, r: AccessRequest, actor: string, text: string): AccessRequest => ({ ...r, history: [...r.history, { at: s.now, actor, text }] })
export const logKey = (s: AppState, k: KeyRecord, actor: string, text: string): KeyRecord => ({ ...k, history: [...k.history, { at: s.now, actor, text }] })
export const setReq = (s: AppState, r: AccessRequest): AppState => ({ ...s, requests: s.requests.map((x) => (x.id === r.id ? r : x)) })
export const setKey = (s: AppState, k: KeyRecord): AppState => ({ ...s, keys: s.keys.map((x) => (x.id === k.id ? k : x)) })

/** A new-key request for the tool admin, after the owner of the existing key said no or can no longer help. */
/** Renewal fields for a key that just got a new end date. A key of 14 days or less gets no 14 day reminder. An emergency key (0 days) gets none. */
export const freshEnd = (days: number) => ({
  renewal: "" as const,
  renewalWith: "",
  renewalBy: "",
  renewalRefused: false,
  remindersSent: days <= 14 ? [14, ...(days === 0 ? [1] : [])] : [],
  graceUntil: "",
})

export function toToolAdmin(s: AppState, r: AccessRequest, actor: string, log: string, reason: string, toRequester: string): AppState {
  const { decider, backup } = decidersFor(r.tool, r.requester)
  const next = logReq(s, { ...r, status: "with_tool_admin", waitingOn: decider, toolAdmin: decider, backupToolAdmin: backup, newKeyReason: reason, movedFrom: "", stageSince: s.now }, actor, log.replace("{to}", decider))
  return post(setReq(s, next), [
    { to: decider, kind: "decision_card", text: `${r.requester} asks for a new ${r.tool} key. A key already does this (${r.duplicateOf.join(", ")}) and ${reason.toLowerCase().replace(/\.$/, "")}.`, requestId: r.id },
    { to: r.requester, kind: "status", text: toRequester.replace("{to}", decider), requestId: r.id },
  ])
}

const ownsLiveMatch = (s: AppState, r: AccessRequest, person: string) => r.duplicateOf.some((id) => s.keys.some((k) => k.id === id && k.owner === person && k.status === "active"))

/** A request that waits on the owner of a key moves on when that owner no longer has the key alive. */
export function recheckReuse(s: AppState): AppState {
  let out = s
  for (const r of s.requests) {
    if (r.status === "with_key_owner" && !ownsLiveMatch(out, r, r.waitingOn)) {
      out = toToolAdmin(out, r, "Keybot", "The key to reuse is gone or has a new owner. New-key request sent to {to}.", "The existing key is no longer available.", `The key you could reuse is no longer available. Your request is now with {to} as a new-key request.`)
    }
  }
  return out
}

