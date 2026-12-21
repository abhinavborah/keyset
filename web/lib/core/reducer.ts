import type { AccessRequest, Action, AppState, Grant, KeyRecord, Message, RequestDraft } from "../types.ts"
import { actionsForScopes, traitsOf } from "./catalog.ts"
import { adminsOf, decidersFor, isProdTool, personByName, securityFor, securityPeople } from "./data.ts"
import { inputOf, isEmergency, narrowerGrant, narrowerReason, askedGrant, preview, relatedKey } from "./rules.ts"
import { seedState } from "./state.ts"
import { addDays, addHours, daysBetween, lengthOf, nextWorkingDay } from "./time.ts"

type Out = AppState | null // null means the action is not allowed
type Note = Omit<Message, "id" | "at">

const post = (s: AppState, notes: Note[]): AppState => ({ ...s, messages: [...s.messages, ...notes.map((m, i) => ({ ...m, id: `M-${s.messages.length + i + 1}`, at: s.now }))] })
const logReq = (s: AppState, r: AccessRequest, actor: string, text: string): AccessRequest => ({ ...r, history: [...r.history, { at: s.now, actor, text }] })
const logKey = (s: AppState, k: KeyRecord, actor: string, text: string): KeyRecord => ({ ...k, history: [...k.history, { at: s.now, actor, text }] })
const setReq = (s: AppState, r: AccessRequest): AppState => ({ ...s, requests: s.requests.map((x) => (x.id === r.id ? r : x)) })
const setKey = (s: AppState, k: KeyRecord): AppState => ({ ...s, keys: s.keys.map((x) => (x.id === k.id ? k : x)) })
const pad = (n: number) => String(n).padStart(3, "0")
const num = (id: string) => Number(id.slice(2))

/** Statuses where one person must decide. */
const DECIDING = ["with_tool_admin", "with_security", "with_oncall_admin"]
const canDecide = (s: AppState, r: AccessRequest) => DECIDING.includes(r.status) && r.waitingOn === s.viewer && s.viewer !== r.requester

function issueKey(s: AppState, r: AccessRequest, grant: Grant): { state: AppState; key: KeyRecord } {
  const traits = traitsOf(actionsForScopes(r.tool, r.asked.scopes))
  const len = lengthOf(grant.duration)
  const id = `K-${pad(Math.max(...s.keys.map((k) => num(k.id))) + 1)}`
  const key: KeyRecord = {
    id,
    tool: r.tool,
    name: `${r.tool.toLowerCase().replace(/\s+/g, "-")}-${r.requester.split(" ")[0].toLowerCase()}-${id.slice(2)}`,
    scopes: grant.scopes,
    target: r.target,
    // A narrower grant no longer reaches the whole tool.
    orgWide: grant === r.asked ? traits.orgWide : false,
    accessLevel: traits.accessLevel,
    sensitivity: traits.sensitivity,
    environment: isProdTool(r.tool) && !grant.scopes.startsWith("test mode") ? "prod" : "non-prod",
    purpose: r.purpose,
    createdBy: r.requester,
    creatorStatus: "active",
    owner: r.requester,
    fallbackOwner: r.fallbackOwner,
    createdAt: s.now.slice(0, 10),
    lastUsedAt: s.now.slice(0, 10),
    dependsOn: "",
    duplicateOf: r.duplicateOf[0] ?? "",
    tier: r.tier,
    flag: isEmergency(r.tier) ? "emergency key, 4 hours" : "new key",
    status: "active",
    expiresAt: len?.hours ? addHours(s.now, len.hours) : addDays(s.now, len?.days ?? (r.tier === "3" ? 30 : 90)),
    claim: "not_needed",
    claimWith: "",
    history: [{ at: s.now, actor: "Keybot", text: `Issued to ${r.requester} for request ${r.id}.` }],
  }
  return { state: { ...s, keys: [...s.keys, key] }, key }
}

const emergencyNotices = (r: AccessRequest, keyId: string): Note[] => [
  ...adminsOf(r.tool).map((to) => ({ to, kind: "emergency_notice" as const, text: `Emergency ${r.tool} key ${keyId} for ${r.requester}, incident ${r.incidentLink}. It ends in 4 hours. You can turn it off now.`, requestId: r.id, keyIds: [keyId] })),
  { to: "#security-review", kind: "emergency_notice", text: `Emergency ${r.tool} key ${keyId} for ${r.requester}, incident ${r.incidentLink}. ${r.security} reviews it the next working day.`, requestId: r.id, keyIds: [keyId] },
]

/** Issue the key and finish a request. */
function finish(s: AppState, r: AccessRequest, grant: Grant, actor: string, text: string): AppState {
  const { state, key } = issueKey(s, r, grant)
  const live = isEmergency(r.tier)
  const next: AccessRequest = logReq(state, { ...r, status: live ? "emergency_live" : "ready", waitingOn: "", stageSince: state.now, granted: grant, issuedKeyId: key.id, expiresAt: key.expiresAt }, actor, `${text} Key ${key.id} issued.`)
  const notes: Note[] = live
    ? [{ to: r.requester, kind: "emergency_granted", text: `Your emergency ${r.tool} key ${key.id} is ready. It ends in 4 hours and cannot be renewed.`, requestId: r.id, keyIds: [key.id] }, ...emergencyNotices(next, key.id)]
    : [{ to: r.requester, kind: "outcome", text: `Your ${r.tool} request ${r.id} is approved. ${grant === r.asked ? "You got what you asked for." : `You got less than you asked for: ${grant.sentence}`} Key ${key.id} is ready and you own it.`, requestId: r.id, keyIds: [key.id] }]
  return post(setReq(state, next), notes)
}

function buildRequest(s: AppState, draft: RequestDraft, forReuse: boolean): AccessRequest | null {
  const p = preview(s, draft, forReuse)
  const input = inputOf(draft)
  if (!input || !p.tier || Object.keys(p.errors).length > 0) return null
  const asked = askedGrant(draft, input.scopes, p.tier)
  const used = s.requests.map((x) => num(x.id))
  const id = draft.presetId && !s.requests.some((x) => x.id === draft.presetId) ? draft.presetId : `R-${pad(Math.max(4, ...used) + 1)}`
  return {
    requester: draft.requester,
    tool: draft.tool,
    target: draft.target,
    purpose: draft.purpose,
    duration: asked.duration,
    fallbackOwner: draft.fallbackOwner,
    productionDown: draft.productionDown,
    incidentLink: draft.incidentLink,
    ...(draft.presetId ? { presetId: draft.presetId } : {}),
    id,
    team: personByName(draft.requester)?.team ?? "",
    scopes: asked.scopes,
    tier: p.tier,
    tierReason: p.tierReason,
    status: "with_tool_admin",
    waitingOn: "",
    toolAdmin: p.tier === "1" ? "" : p.decider === "Self-serve, 4 hours" ? decidersFor(draft.tool, draft.requester).decider : p.decider,
    backupToolAdmin: p.backup,
    security: p.thenSecurity,
    duplicateOf: p.duplicates.map((k) => k.id),
    relatedKey: relatedKey(s, draft, input.scopes, isEmergency(p.tier)),
    newKeyReason: draft.newKeyReason,
    submittedAt: s.now,
    stageSince: s.now,
    targetTime: p.targetTime,
    asked,
    narrower: narrowerGrant(draft.tool, input.scopes, draft.target),
    toolAdminApproved: null,
    granted: null,
    declineReason: "",
    declineNextStep: "",
    issuedKeyId: "",
    expiresAt: "",
    history: [{ at: s.now, actor: draft.requester, text: `Requested ${asked.can.map((c) => c.text).join("; ")} on ${draft.tool}.` }],
  }
}

function submit(s: AppState, draft: RequestDraft): Out {
  const r = buildRequest(s, draft, false)
  if (!r) return null
  const base = { ...s, requests: [...s.requests, r] }
  const card = (to: string, text: string): Note => ({ to, kind: "decision_card", text, requestId: r.id })
  if (r.tier === "1") return finish(base, logReq(base, r, "Keybot", "Tier 1: approved at once, no person needed."), r.asked, "Keybot", "Approved at once.")
  if (r.tier === "Emergency") return finish(base, r, r.asked, "Keybot", `Emergency: granted at once on incident ${r.incidentLink}.`)
  const waiting = r.tier === "Emergency plus admin approval" ? "with_oncall_admin" : "with_tool_admin"
  const next = logReq(base, { ...r, status: waiting, waitingOn: r.toolAdmin }, "Keybot", `Sent to ${r.toolAdmin}. Target: ${r.targetTime}.`)
  return post(setReq(base, next), [
    { to: r.requester, kind: "status", text: `Request ${r.id} for ${r.tool} is with ${r.toolAdmin}. Target: ${r.targetTime}.`, requestId: r.id },
    card(r.toolAdmin, waiting === "with_oncall_admin" ? `${r.requester} needs an emergency ${r.tool} key with admin scope. Approve within 15 minutes.` : `${r.requester} asks for a ${r.tool} key (Tier ${r.tier}). ${r.tierReason}`),
  ])
}

function askOwner(s: AppState, draft: RequestDraft): Out {
  const r = buildRequest(s, draft, true)
  if (!r || isEmergency(r.tier)) return null
  const key = s.keys.find((k) => r.duplicateOf.includes(k.id) && k.owner && k.owner !== r.requester)
  if (!key) return null
  const base = { ...s, requests: [...s.requests, logReq(s, { ...r, status: "with_key_owner", waitingOn: key.owner }, "Keybot", `A key already does this. Asked ${key.owner}, owner of ${key.id}, to add the service. No secret is shared.`)] }
  return post(base, [
    { to: key.owner, kind: "owner_ask", text: `${r.requester} (${r.team}) asks to add a service to ${key.id} ${key.name}, so it also posts to ${r.target}. Purpose: ${r.purpose}`, requestId: r.id, keyIds: r.duplicateOf },
    { to: r.requester, kind: "status", text: `Request ${r.id} is with ${key.owner}, owner of ${key.id}. No new key is made if they agree.`, requestId: r.id },
  ])
}

function ownerReply(s: AppState, id: string, accept: boolean): Out {
  const r = s.requests.find((x) => x.id === id)
  if (!r || r.status !== "with_key_owner" || r.waitingOn !== s.viewer || s.viewer === r.requester) return null
  const key = r.duplicateOf.find((k) => s.keys.find((x) => x.id === k)?.owner === s.viewer) ?? r.duplicateOf[0]
  if (accept) {
    const next = logReq(s, { ...r, status: "reused", waitingOn: "", stageSince: s.now }, s.viewer, `${s.viewer} will add the service to ${key}. No new key.`)
    return post(setReq(s, next), [{ to: r.requester, kind: "outcome", text: `${s.viewer} will add your service to ${key}. No new key is made.`, requestId: r.id, keyIds: [key] }])
  }
  const { decider, backup } = decidersFor(r.tool, r.requester)
  const next = logReq(s, { ...r, status: "with_tool_admin", waitingOn: decider, toolAdmin: decider, backupToolAdmin: backup, newKeyReason: "The owner of the existing key said no.", stageSince: s.now }, s.viewer, `${s.viewer} said no. New-key request sent to ${decider} with the duplicate flag.`)
  return post(setReq(s, next), [
    { to: decider, kind: "decision_card", text: `${r.requester} asks for a new ${r.tool} key. A key already does this (${r.duplicateOf.join(", ")}) and its owner said no.`, requestId: r.id },
    { to: r.requester, kind: "status", text: `${s.viewer} said no. Your request is now with ${decider} as a new-key request.`, requestId: r.id },
  ])
}

function approve(s: AppState, id: string, which: "asked" | "narrower"): Out {
  const r = s.requests.find((x) => x.id === id)
  if (!r || !canDecide(s, r) || (which === "narrower" && !r.narrower)) return null
  const grant = which === "narrower" ? r.narrower! : r.asked
  const actor = s.viewer
  const said = `${actor} approved ${which === "narrower" ? `the narrower grant. ${narrowerReason(r.target)}` : "as asked"}.`
  if (r.status === "with_oncall_admin") return finish(s, r, grant, actor, `${said} Emergency key.`)
  if (r.status === "with_security") {
    if (r.toolAdminApproved === "narrower" && which === "asked") {
      // Security may approve what the tool admin approved or less. More goes back.
      const back = logReq(s, { ...r, status: "with_tool_admin", waitingOn: r.toolAdmin, toolAdminApproved: null, stageSince: s.now }, actor, `${actor} wanted a wider grant than ${r.toolAdmin} approved. Back to ${r.toolAdmin}.`)
      return post(setReq(s, back), [{ to: r.toolAdmin, kind: "decision_card", text: `${actor} (security) wants to approve more than you did for ${r.requester}. Please decide again.`, requestId: r.id }])
    }
    return finish(s, r, grant, actor, said)
  }
  const nextSecurity = r.tier === "3" ? securityFor(r.requester, [actor]) : ""
  if (!nextSecurity) return finish(s, { ...r, toolAdminApproved: which }, grant, actor, said)
  const next = logReq(s, { ...r, status: "with_security", waitingOn: nextSecurity, security: nextSecurity, toolAdminApproved: which, stageSince: s.now }, actor, `${said} Sent to ${nextSecurity} in security.`)
  return post(setReq(s, next), [
    { to: nextSecurity, kind: "decision_card", text: `${actor} approved ${which === "narrower" ? "a narrower grant" : "as asked"} for ${r.requester}'s ${r.tool} request. Your decision is next.`, requestId: r.id },
    { to: "#security-review", kind: "info", text: `${r.id} (${r.tool}, Tier 3) is with ${nextSecurity}.`, requestId: r.id },
    { to: r.requester, kind: "status", text: `Request ${r.id} passed ${actor} and is with ${nextSecurity} in security.`, requestId: r.id },
  ])
}

function decline(s: AppState, id: string, reason: string, nextStep: string): Out {
  const r = s.requests.find((x) => x.id === id)
  if (!r || !canDecide(s, r) || !reason.trim()) return null
  const next = logReq(s, { ...r, status: "declined", waitingOn: "", declineReason: reason, declineNextStep: nextStep, stageSince: s.now }, s.viewer, `${s.viewer} declined. Reason: ${reason}`)
  return post(setReq(s, next), [{ to: r.requester, kind: "outcome", text: `Your ${r.tool} request ${r.id} was declined. Reason: ${reason}. Next step: ${nextStep}`, requestId: r.id }])
}

/** An emergency key stopped by expiry or by hand. The review waits on the reviewer. */
function endEmergency(s: AppState, r: AccessRequest, why: string): AppState {
  const next = logReq(s, { ...r, status: "emergency_ended", waitingOn: r.security, stageSince: s.now }, "Keybot", `${why} ${r.security} reviews it.`)
  return post(setReq(s, next), [
    { to: r.security, kind: "review_card", text: `Review the emergency ${r.tool} key of ${r.requester}, incident ${r.incidentLink}.`, requestId: r.id, keyIds: [r.issuedKeyId] },
    { to: "#security-review", kind: "review_card", text: `${why} Review waits on ${r.security}.`, requestId: r.id, keyIds: [r.issuedKeyId] },
  ])
}

const canManage = (s: AppState, k: KeyRecord) => [k.owner, k.claimWith].includes(s.viewer) || adminsOf(k.tool).includes(s.viewer) || securityPeople.includes(s.viewer)

function turnOff(s: AppState, keyId: string): Out {
  const k = s.keys.find((x) => x.id === keyId)
  if (!k || k.status === "off" || k.status === "expired" || !canManage(s, k)) return null
  // A key nobody owns is only paused, and never while it is in use or something depends on it.
  const pause = !k.owner && k.status === "active"
  if (pause && (daysBetween(s.now, k.lastUsedAt) <= 7 || k.dependsOn)) return null
  const next = logKey(s, { ...k, status: pause ? "paused" : "off" }, s.viewer, pause ? "Paused for 14 days, then turned off. Turn it back on to keep it." : "Turned off.")
  const out = setKey(s, next)
  const live = s.requests.find((r) => r.issuedKeyId === keyId && r.status === "emergency_live")
  return live ? endEmergency(out, live, `${s.viewer} turned off the emergency key ${keyId}.`) : out
}

function turnOn(s: AppState, keyId: string): Out {
  const k = s.keys.find((x) => x.id === keyId)
  if (!k || k.status !== "paused" || !canManage(s, k)) return null
  return setKey(s, logKey(s, { ...k, status: "active" }, s.viewer, "Turned back on."))
}

function setOwner(s: AppState, keyId: string, owner: string): Out {
  const k = s.keys.find((x) => x.id === keyId)
  const p = personByName(owner)
  if (!k || !p || p.status !== "active" || k.status === "off" || k.status === "expired" || !canManage(s, k)) return null
  return setKey(s, logKey(s, { ...k, owner, claim: k.claim === "waiting" || k.claim === "escalated" ? "kept" : k.claim, claimWith: "" }, s.viewer, `Owner set to ${owner}.`))
}

function claimKeep(s: AppState, keyId: string, purpose: string, days: number): Out {
  const k = s.keys.find((x) => x.id === keyId)
  if (!k || k.claimWith !== s.viewer || (k.claim !== "waiting" && k.claim !== "escalated") || !purpose.trim() || (days !== 30 && days !== 90)) return null
  const mgr = personByName(s.viewer)?.manager ?? ""
  return setKey(s, logKey(s, { ...k, owner: s.viewer, purpose: purpose.trim(), fallbackOwner: k.fallbackOwner || mgr, expiresAt: addDays(s.now, days), claim: "kept", claimWith: "" }, s.viewer, `Kept. Purpose added, expires in ${days} days.`))
}

function claimNotMine(s: AppState, keyId: string): Out {
  const k = s.keys.find((x) => x.id === keyId)
  if (!k || k.claimWith !== s.viewer || (k.claim !== "waiting" && k.claim !== "escalated")) return null
  // Not mine goes to the tool admin. A tool admin who says it goes to security. Security has nowhere left.
  const admins = adminsOf(k.tool)
  const to = admins.includes(s.viewer) ? securityFor("", [s.viewer]) : admins[0]
  if (!to || securityPeople.includes(s.viewer)) return null
  return post(setKey(s, logKey(s, { ...k, claim: "escalated", claimWith: to }, s.viewer, `Not mine. Sent to ${to}.`)), [{ to, kind: "claim", text: `${s.viewer} says ${k.id} ${k.name} is not theirs. Please keep it, find an owner, or turn it off.`, keyIds: [k.id] }])
}

function markReviewed(s: AppState, id: string): Out {
  const r = s.requests.find((x) => x.id === id)
  if (!r || r.status !== "emergency_ended" || r.waitingOn !== s.viewer || s.viewer === r.requester) return null
  // The review cannot close while the related key has no owner.
  if (r.relatedKey && !s.keys.find((k) => k.id === r.relatedKey)?.owner) return null
  return post(setReq(s, logReq(s, { ...r, status: "reviewed", waitingOn: "", stageSince: s.now }, s.viewer, `${s.viewer} reviewed the emergency grant.`)), [{ to: "#security-review", kind: "info", text: `${r.id} reviewed by ${s.viewer}.`, requestId: r.id }])
}

/** Ends emergency keys and other keys whose time is up. */
function expire(s: AppState): AppState {
  let out = s
  for (const k of s.keys) {
    if (k.status === "active" && k.expiresAt && k.expiresAt <= s.now) out = setKey(out, logKey(out, { ...k, status: "expired" }, "Keybot", "Expired."))
  }
  for (const r of s.requests) if (r.status === "emergency_live" && r.expiresAt <= s.now) out = endEmergency(out, r, `Emergency key ${r.issuedKeyId} for ${r.requester} expired.`)
  return out
}

/** Every waiting request moves one step toward its backup. */
function escalate(s: AppState): AppState {
  let out = s
  for (const r of s.requests) {
    let to = ""
    let status = r.status
    if (r.status === "with_key_owner") {
      to = decidersFor(r.tool, r.requester).decider
      status = "with_tool_admin"
    } else if (r.status === "with_tool_admin" || r.status === "with_oncall_admin") {
      const chain = [r.toolAdmin, r.backupToolAdmin, securityFor(r.requester)].filter((n, i, a) => n && n !== r.requester && a.indexOf(n) === i)
      to = chain[chain.indexOf(r.waitingOn) + 1] ?? ""
    } else if (r.status === "with_security") {
      to = securityFor(r.requester, [r.waitingOn])
    }
    if (!to || to === r.waitingOn) continue
    const keepSecurity = r.status === "with_security" ? { security: to } : {}
    const next = logReq(out, { ...r, status, waitingOn: to, toolAdmin: r.status === "with_key_owner" ? to : r.toolAdmin, ...keepSecurity, stageSince: out.now }, "Keybot", `Target time passed. Moved from ${r.waitingOn} to ${to}.`)
    out = post(setReq(out, next), [{ to, kind: "decision_card", text: `${r.requester}'s ${r.tool} request ${r.id} moved to you because ${r.waitingOn} did not act in time.`, requestId: r.id }])
  }
  return out
}

function advance(s: AppState, to: "target_passed" | "next_working_day"): AppState {
  // shortcut: a fixed 2 hour step. It stays under the 4 hour emergency key, so it never ends one.
  const now = to === "target_passed" ? addHours(s.now, 2) : nextWorkingDay(s.now)
  const moved = { ...s, now }
  return expire(to === "target_passed" ? escalate(moved) : moved)
}

export function reduce(state: AppState, action: Action): AppState {
  const out = ((): Out => {
    switch (action.type) {
      case "view_as":
        return personByName(action.person) ? { ...state, viewer: action.person } : null
      case "set_draft":
        return { ...state, draft: action.draft }
      case "submit":
        return submit(state, action.draft)
      case "ask_owner_to_reuse":
        return askOwner(state, action.draft)
      case "owner_reply":
        return ownerReply(state, action.requestId, action.accept)
      case "approve":
        return approve(state, action.requestId, action.grant)
      case "decline":
        return decline(state, action.requestId, action.reason, action.nextStep)
      case "turn_off_key":
        return turnOff(state, action.keyId)
      case "turn_on_key":
        return turnOn(state, action.keyId)
      case "set_owner":
        return setOwner(state, action.keyId, action.owner)
      case "claim_keep":
        return claimKeep(state, action.keyId, action.purpose, action.expiresInDays)
      case "claim_not_mine":
        return claimNotMine(state, action.keyId)
      case "mark_reviewed":
        return markReviewed(state, action.requestId)
      case "advance":
        return advance(state, action.to)
      case "reset":
        return seedState()
    }
  })()
  return out ?? state
}
