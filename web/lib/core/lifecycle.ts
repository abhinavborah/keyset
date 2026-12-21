// The last part of a key's life: reminders, renewal, grace at the end date, and handover when someone leaves.
// Everything here is a pure function of the state. The only clock is state.now.
import type { AppState, KeyRecord } from "../types.ts"
import { adminsOf, managerOf, personByName, reviewerFor, securityFor, seed, tools } from "./data.ts"
import { freshEnd, logKey, logReq, post, recheckReuse, setKey, setReq, type Note } from "./ops.ts"
import { durationsFor, isEmergency } from "./rules.ts"
import { ago } from "./state.ts"
import { addDays, dayText, daysBetween } from "./time.ts"

/** Out is the new state, or one plain sentence that says why the action is not allowed. */
type Out = AppState | string

const day = (iso: string) => iso.slice(0, 10)
const show = (s: AppState, iso: string) => dayText(s.now, iso)
const stop = (text: string) => text.trim().replace(/\.+$/, "")
const GRACE_DAYS = 7
const HANDOVER_DAYS = 7

/** True when the person works here and has not left in the app. */
export const isHere = (state: AppState, name: string): boolean => personByName(name)?.status === "active" && !state.left.includes(name)

/** Manager of a person, when the manager is still here. */
const managerHere = (state: AppState, name: string) => {
  const m = managerOf(name)
  return m && isHere(state, m) ? m : ""
}
/** The owner, then the fallback owner when that person is still here. */
const ownerSide = (state: AppState, k: KeyRecord): string[] => [k.owner, k.fallbackOwner].filter((n, i, a) => n && isHere(state, n) && a.indexOf(n) === i)
/** A tool admin who is none of the excluded people, else a security person. */
const adminFor = (tool: string, exclude: string[]): string => adminsOf(tool).find((a) => !exclude.includes(a)) ?? securityFor("", exclude)

/** Something used the key in the last 7 days, or something depends on it. */
export const inUse = (state: AppState, k: KeyRecord) => (k.lastUsedAt !== "" && daysBetween(state.now, k.lastUsedAt) <= 7) || k.dependsOn !== ""
const lastUse = (state: AppState, k: KeyRecord) => (k.lastUsedAt ? `last used ${ago(state, k.lastUsedAt)}` : "never used")

/** Days a renewed key lives: 90, 90 or 30 by tier. Emergency keys cannot be renewed, so 0. */
export const renewalDays = (k: KeyRecord): number => (isEmergency(k.tier) ? 0 : durationsFor(k.tier)[0].days)

/** A key with no use for 90 days or more, or never used, needs a reason to renew. The tool admin who only confirms a request needs none. */
export const needsRenewalReason = (state: AppState, k: KeyRecord): boolean => !(k.renewal === "with_admin" && k.renewalBy) && (k.lastUsedAt === "" || daysBetween(state.now, k.lastUsedAt) >= 90)

/** "" when the viewer may renew this key now, else the plain reason why not. */
export function canRenew(state: AppState, k: KeyRecord): string {
  const v = state.viewer
  if (k.status !== "active") return "This key is not active, so it cannot be renewed. Ask for a new key."
  if (isEmergency(k.tier)) return "An emergency key cannot be renewed."
  if (!k.expiresAt) return "This key has no end date."
  if (k.renewalRefused) return `${k.renewalWith} said no to the renewal. The key ends on ${show(state, k.expiresAt)}. Ask for a new key then.`
  if (k.renewal === "with_admin") {
    if (v !== k.renewalWith) return `Only ${k.renewalWith} can answer this renewal now.`
    if (v === k.owner || v === k.renewalBy) return "Nobody confirms their own renewal. Someone else must."
    return ""
  }
  if (k.renewal !== "reminded") return "Renewal opens with the first reminder, before the end date."
  if (v !== k.owner && v !== k.fallbackOwner) return `Only ${k.owner} or the fallback owner can renew this key.`
  return ""
}

const tell = (state: AppState, k: KeyRecord, to: string[], text: string, kind: Note["kind"] = "info"): Note[] =>
  to.filter((n, i, a) => n && isHere(state, n) && a.indexOf(n) === i).map((n) => ({ to: n, kind, text, keyIds: [k.id] }))

/** The key stops. The people who must know are told, so a key never ends without a message. */
function endKey(s: AppState, k: KeyRecord, actor: string, log: string, to: string[], text: string): AppState {
  const next = logKey(s, { ...k, status: "expired", renewal: "", claimDue: "", claim: k.claim === "waiting" || k.claim === "escalated" ? "turned_off" : k.claim, claimWith: k.claim === "waiting" || k.claim === "escalated" ? "" : k.claimWith }, actor, log)
  return post(setKey(s, next), tell(s, k, to, text))
}

function renew(s: AppState, keyId: string, reason: string): Out {
  const k = s.keys.find((x) => x.id === keyId)
  if (!k) return "That key does not exist."
  const why = canRenew(s, k)
  if (why) return why
  const v = s.viewer
  if (needsRenewalReason(s, k) && !stop(reason)) return "Say why the key is still needed. Nobody used it for 90 days or more."
  const said = stop(reason) ? ` Reason: ${stop(reason)}.` : ""
  const use = lastUse(s, k)
  if (k.tier === "3" && k.renewal === "reminded") {
    const admin = adminFor(k.tool, [k.owner, k.fallbackOwner, v])
    if (!admin) return "No tool admin is free to confirm. Ask security."
    const next = logKey(s, { ...k, renewal: "with_admin", renewalWith: admin, renewalBy: v }, v, `Asked to renew. Sent to ${admin} to confirm.${said}`)
    return post(setKey(s, next), [
      { to: admin, kind: "renewal", text: `${v} asks to renew the Tier 3 ${k.tool} key ${k.id} ${k.name}. It was ${use}.${said} Confirm with one click, or say no.`, keyIds: [k.id] },
      ...tell(s, k, [v], `Your renewal of ${k.id} is with ${admin}. The key keeps its end date, ${show(s, k.expiresAt)}, until they answer.`),
    ])
  }
  const days = renewalDays(k)
  const end = addDays(s.now, days)
  const next = logKey(s, { ...k, expiresAt: end, ...freshEnd(days) }, v, `Renewed for ${days} days, until ${show(s, end)}.${said}`)
  return post(setKey(s, next), tell(s, k, ownerSide(s, k).filter((n) => n !== v), `${v} renewed ${k.id} ${k.name}. It now ends on ${show(s, end)}.`))
}

function refuse(s: AppState, keyId: string, reason: string): Out {
  const k = s.keys.find((x) => x.id === keyId)
  if (!k) return "That key does not exist."
  if (k.status !== "active" || k.renewal !== "with_admin") return "No renewal is waiting for an answer on this key."
  if (s.viewer !== k.renewalWith) return `Only ${k.renewalWith} can say no to this renewal.`
  if (!stop(reason)) return "Give a reason for saying no."
  const v = s.viewer
  if (k.graceUntil) {
    // In grace the end date has passed already, so no ends now.
    return endKey(s, k, v, `${v} said no to the renewal in grace. Key ended. Reason: ${stop(reason)}.`, ownerSide(s, k), `${v} said no to renewing ${k.id} ${k.name}, so it ended. Reason: ${stop(reason)}.`)
  }
  const next = logKey(s, { ...k, renewal: "", renewalRefused: true }, v, `${v} said no to the renewal. The key ends on ${show(s, k.expiresAt)}. Reason: ${stop(reason)}.`)
  return post(setKey(s, next), tell(s, k, ownerSide(s, k), `${v} said no to renewing ${k.id} ${k.name}. It ends on ${show(s, k.expiresAt)}. Reason: ${stop(reason)}.`))
}

/** True when the key still works at the new clock: not past its end date without grace left, and not refused at the end date. */
const worksAt = (k: KeyRecord, now: string) => {
  if (!k.expiresAt || k.expiresAt > now) return true
  return !k.renewalRefused && (k.graceUntil || addDays(k.expiresAt, GRACE_DAYS)) > now
}

/** Keys that are in use move their last use with the clock, so a used key stays in use. A key that stops at the new clock keeps its last use. */
export function moveUse(s: AppState, from: string): AppState {
  const issued = new Set(s.requests.map((r) => r.issuedKeyId).filter(Boolean))
  return {
    ...s,
    keys: s.keys.map((k) => {
      if (k.status !== "active" || !worksAt(k, s.now)) return k
      // A key issued in the app counts as in use from the first clock move after it is ready.
      if (k.lastUsedAt === "") return issued.has(k.id) ? { ...k, lastUsedAt: day(s.now) } : k
      if (daysBetween(from, k.lastUsedAt) > 7) return k
      return { ...k, lastUsedAt: day(addDays(day(s.now), -daysBetween(from, k.lastUsedAt))) }
    }),
  }
}

/** A claim goes one step up: a tool admin, or security when the person is a tool admin. "" when there is no step left. */
export const claimUp = (tool: string, from: string): string => {
  const admins = adminsOf(tool)
  const to = admins.includes(from) ? securityFor("", [from]) : (admins.find((a) => a !== from) ?? "")
  return to === from ? "" : to
}

/** Everything a clock jump can pass, applied to each live key in its last state only. */
export function runDates(s: AppState): AppState {
  let out = s
  for (const first of s.keys) {
    let k = out.keys.find((x) => x.id === first.id)!
    if (k.status !== "active" || isEmergency(k.tier)) continue
    // Handover: no answer in 7 days. The claim goes up and the key stays on.
    if (k.claim === "waiting" && k.claimDue && k.claimDue <= out.now) {
      const to = claimUp(k.tool, k.claimWith)
      const from = k.claimWith
      const next = logKey(out, { ...k, claim: to ? "escalated" : k.claim, claimWith: to || k.claimWith, claimDue: "" }, "Keybot", to ? `${from} did not answer in 7 days. Claim sent to ${to}. The key still works.` : `${from} did not answer in 7 days.`)
      out = post(setKey(out, next), to ? [{ to, kind: "claim", text: `${from} did not answer about ${k.id} ${k.name} in 7 days. The key still works. Keep it, find an owner, or turn it off.`, keyIds: [k.id] }] : [])
      k = next
    }
    if (!k.expiresAt || !k.owner) continue
    const end = k.expiresAt
    if (end <= out.now) out = ended(out, k)
    else if (addDays(end, -1) <= out.now && !k.remindersSent.includes(1)) out = remind(out, k, 1)
    else if (addDays(end, -14) <= out.now && !k.remindersSent.includes(14)) out = remind(out, k, 14)
  }
  return recheckReuse(out)
}

function remind(s: AppState, k: KeyRecord, days: 14 | 1): AppState {
  const sent = [...new Set([...k.remindersSent, 14, ...(days === 1 ? [1] : [])])]
  // After a no, or while the admin has the question, the owner gets no reminder.
  if (k.renewalRefused || k.renewal === "with_admin") return setKey(s, { ...k, remindersSent: sent })
  const when = days === 1 ? "tomorrow" : "in 14 days"
  const base = `ends ${when}, on ${show(s, k.expiresAt)}`
  const notes: Note[] = ownerSide(s, k).map((to) => ({
    to,
    kind: "renewal",
    text: to === k.owner ? `Your ${k.tool} key ${k.id} ${k.name} ${base}. It was ${lastUse(s, k)}. Renew it with one click, or let it end.` : `You are the fallback owner of ${k.tool} key ${k.id} ${k.name}, owned by ${k.owner}. It ${base}. It was ${lastUse(s, k)}. You can renew it.`,
    keyIds: [k.id],
  }))
  return post(setKey(s, logKey(s, { ...k, renewal: "reminded", remindersSent: sent }, "Keybot", `Reminder sent: the key ends in ${days === 1 ? "1 day" : "14 days"}.`)), notes)
}

/** The end date has passed. */
function ended(s: AppState, k: KeyRecord): AppState {
  const graceEnd = k.graceUntil || addDays(k.expiresAt, GRACE_DAYS)
  const date = show(s, k.expiresAt)
  if (k.renewalRefused) return endKey(s, k, "Keybot", `Ended on ${date}. ${k.renewalWith} did not renew it.`, ownerSide(s, k), `${k.id} ${k.name} ended on ${date}. ${k.renewalWith} did not renew it.`)
  if (!k.graceUntil && !inUse(s, k)) return endKey(s, k, "Keybot", `Ended on ${date}. Nothing used it in the last 7 days.`, ownerSide(s, k), `${k.id} ${k.name} ended on ${date}. Nothing used it in the last 7 days, so it stopped.`)
  if (graceEnd <= s.now) {
    // Grace ended. A jump may pass the end date and the grace in one step, so the grace is kept on the record.
    const to = [...ownerSide(s, k), k.renewalWith || adminFor(k.tool, [k.owner, k.fallbackOwner]), reviewerFor(k.owner)]
    return endKey(s, { ...k, graceUntil: graceEnd }, "Keybot", `Grace ended on ${show(s, graceEnd)} with no answer. Key ended.`, to, `${k.id} ${k.name} ended. It was in use, and nobody renewed it during the 7 days of grace.`)
  }
  if (k.graceUntil) return s
  // In use: 7 more days of grace, and the tool admin decides.
  const admin = k.renewalWith || adminFor(k.tool, [k.owner, k.fallbackOwner])
  const next = logKey(s, { ...k, graceUntil: graceEnd, renewal: "with_admin", renewalWith: admin }, "Keybot", `Passed its end date, ${date}, but it is in use. It keeps working until ${show(s, graceEnd)}. ${admin} renews it or turns it off.`)
  return post(setKey(s, next), [
    ...tell(s, k, ownerSide(s, k), `${k.id} ${k.name} passed its end date, ${date}, but it is in use. It keeps working until ${show(s, graceEnd)}. ${admin} decides if it is renewed.`),
    ...(admin ? [{ to: admin, kind: "renewal" as const, text: `${k.owner} did not renew the ${k.tool} key ${k.id} ${k.name}, and it is in use (${lastUse(s, k)}). It keeps working until ${show(s, graceEnd)}. Renew it or turn it off.`, keyIds: [k.id] }] : []),
  ])
}

export type KeyDate = { date: string; keyId: string; kind: "reminder" | "end_date" | "grace_end" | "handover_limit"; person: string }
/** The next date after now that does something: a reminder, an end date, the end of grace, or a handover limit. Null when there is none. */
export function nextKeyDate(state: AppState): KeyDate | null {
  const out: KeyDate[] = []
  for (const k of state.keys) {
    if (k.status !== "active" || isEmergency(k.tier)) continue
    if (k.claim === "waiting" && k.claimDue) out.push({ date: k.claimDue, keyId: k.id, kind: "handover_limit", person: k.claimWith })
    if (!k.expiresAt || !k.owner) continue
    if (k.graceUntil) out.push({ date: k.graceUntil, keyId: k.id, kind: "grace_end", person: k.renewalWith })
    else {
      out.push({ date: k.expiresAt, keyId: k.id, kind: "end_date", person: k.owner })
      if (!k.renewalRefused && k.renewal !== "with_admin") for (const d of [14, 1]) if (!k.remindersSent.includes(d)) out.push({ date: addDays(k.expiresAt, -d), keyId: k.id, kind: "reminder", person: k.owner })
    }
  }
  return out.filter((e) => e.date > state.now).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.keyId < b.keyId ? -1 : a.keyId > b.keyId ? 1 : 0))[0] ?? null
}

/** The key goes to a new owner. The question that was open goes with it, never to a person who left. */
export function keyOwnerChanged(s: AppState, k: KeyRecord, by: string, tellOwner = true): { key: KeyRecord; notes: Note[] } {
  let key = k
  const notes: Note[] = []
  if (key.renewal === "with_admin") {
    // Nobody confirms their own renewal, and nobody who left confirms anything.
    if (key.renewalWith === key.owner || key.renewalWith === key.renewalBy || !isHere(s, key.renewalWith)) {
      const admin = adminFor(key.tool, [key.owner, key.fallbackOwner, key.renewalBy])
      key = logKey(s, { ...key, renewalWith: admin }, by, `The renewal question moved to ${admin}.`)
      notes.push({ to: admin, kind: "renewal", text: `${key.owner} now owns the ${key.tool} key ${key.id} ${key.name}. Its renewal waits on you. It ends on ${show(s, key.expiresAt)}.`, keyIds: [key.id] })
    }
  } else if (key.renewal === "reminded" && tellOwner) {
    notes.push({ to: key.owner, kind: "renewal", text: `You now own ${key.tool} key ${key.id} ${key.name}. It ends on ${show(s, key.expiresAt)}. Renew it with one click, or let it end.`, keyIds: [key.id] })
  }
  return { key, notes }
}

const REFUSE_LEAVE = (person: string, why: string) => `${person} ${why}. The prototype only shows a person with no approval duties leaving.`
/** One person leaves. Each live key goes to a new owner who has 7 days to keep it or turn it off. */
function personLeft(s: AppState, person: string): Out {
  const p = personByName(person)
  if (!p) return "Choose a person from the list."
  if (p.status !== "active" || s.left.includes(person)) return `${person} is not here any more.`
  const admin = tools.filter((t) => adminsOf(t).includes(person))
  if (admin.length > 0) return REFUSE_LEAVE(person, `is a tool admin for ${admin.join(", ")}`)
  if (p.team === "Security") return REFUSE_LEAVE(person, "is in security and reviews requests")
  const reports = seed.people.filter((x) => x.manager === person && isHere(s, x.name))
  if (reports.length > 0) return REFUSE_LEAVE(person, `is the manager of ${reports.map((x) => x.name).join(", ")}`)

  let out: AppState = { ...s, left: [...s.left, person] }
  const notes: Note[] = []
  const due = addDays(s.now, HANDOVER_DAYS)
  const handed: Record<string, string[]> = {}
  const newFallback = (owner: string) => {
    const m = managerHere(out, owner)
    return m && m !== owner && m !== person ? m : ""
  }
  for (const k of s.keys) {
    const here = () => out.keys.find((x) => x.id === k.id)!
    if (k.status === "active" && k.owner === person) {
      const fb = k.fallbackOwner && k.fallbackOwner !== person && isHere(out, k.fallbackOwner) ? k.fallbackOwner : ""
      const to = fb || managerHere(out, person) || adminFor(k.tool, [person])
      const emergency = isEmergency(k.tier)
      let key: KeyRecord = logKey(out, { ...k, owner: to, fallbackOwner: fb && fb !== to ? fb : newFallback(to), ...(emergency ? {} : { claim: "waiting" as const, claimWith: to, claimDue: due, handoverFrom: person }) }, "Keybot", emergency ? `${person} left. The key goes to ${to} and ends on its own time.` : `${person} left. The key goes to ${to}, who has until ${show(s, due)} to keep it or turn it off.`)
      const moved = keyOwnerChanged(out, key, "Keybot", false)
      key = moved.key
      out = setKey(out, key)
      notes.push(...moved.notes)
      if (!emergency) (handed[to] ??= []).push(k.id)
      else notes.push({ to, kind: "info", text: `${person} left. You now own the emergency key ${k.id}. It ends on its own time.`, keyIds: [k.id] })
    } else if (k.status === "active" && k.fallbackOwner === person) {
      // Only the fallback owner left: the manager of the owner takes the place.
      const fb = newFallback(k.owner)
      out = setKey(out, logKey(out, { ...k, fallbackOwner: fb }, "Keybot", `${person} left. ${fb ? `${fb}, the manager of ${k.owner}, is the new fallback owner.` : "The key has no fallback owner now."}`))
      if (fb) notes.push({ to: fb, kind: "info", text: `${person} left. You are now the fallback owner of ${k.id} ${k.name}, owned by ${k.owner}.`, keyIds: [k.id] })
    }
    const cur = here()
    // A claim that waited on the person goes to the tool admin.
    if (cur.status !== "off" && cur.status !== "expired" && cur.claimWith === person && (cur.claim === "waiting" || cur.claim === "escalated")) {
      const to = adminFor(cur.tool, [person])
      out = setKey(out, logKey(out, { ...cur, claim: "escalated", claimWith: to, claimSince: out.now, claimDue: "" }, "Keybot", `${person} left. Claim sent to ${to}.`))
      notes.push({ to, kind: "claim", text: `${person} left, and ${cur.id} ${cur.name} waited on them. Keep it, find an owner, or turn it off.`, keyIds: [cur.id] })
    }
  }
  for (const [to, ids] of Object.entries(handed)) {
    const list = ids.map((id) => out.keys.find((x) => x.id === id)!)
    notes.push({ to, kind: "claim", text: `${person} left. ${ids.length === 1 ? "A key goes" : `${ids.length} keys go`} to you: ${ids.join(", ")}. ${ids.length === 1 ? "It keeps" : "They keep"} working. Keep ${ids.length === 1 ? "it" : "them"}, turn ${ids.length === 1 ? "it" : "them"} off, or say ${ids.length === 1 ? "it is" : "they are"} not yours by ${show(s, due)}.${list.some((k) => k.renewal === "reminded") ? " A renewal is open: see the key." : ""}`, keyIds: ids })
  }
  // Open requests of the person close. A reuse question that waited on them moves on in recheckReuse.
  for (const r of out.requests) {
    if (r.requester !== person || !["with_tool_admin", "with_security", "with_key_owner", "with_oncall_admin"].includes(r.status)) continue
    const next = logReq(out, { ...r, status: "declined", waitingOn: "", declineReason: "the requester left", declineNextStep: "Nothing to do. The request is closed.", stageSince: out.now }, "Keybot", `${person} left. Request closed: the requester left.`)
    out = setReq(out, next)
    if (r.waitingOn && r.waitingOn !== person) notes.push({ to: r.waitingOn, kind: "info", text: `Request ${r.id} is closed: the requester, ${person}, left.`, requestId: r.id })
  }
  const first = Object.values(handed)[0]
  const viewer = out.viewer !== person ? out.viewer : (first ? out.keys.find((x) => x.id === first[0])!.owner : managerHere(out, person) || seed.people.find((x) => isHere(out, x.name))!.name)
  const draft = out.draft && (out.draft.requester === person || out.draft.fallbackOwner === person) ? null : out.draft
  return recheckReuse(post({ ...out, viewer, draft }, notes))
}

export { renew, refuse, personLeft }
