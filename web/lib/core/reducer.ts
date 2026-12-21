import type { AccessRequest, Action, AppState, Grant, KeyRecord, Message, RequestDraft } from "../types.ts"
import { actionsForScopes, traitsOf, verbPhrase } from "./catalog.ts"
import { adminsOf, claimantOf, decidersFor, isProdTool, managerOf, personByName, securityFor, securityPeople } from "./data.ts"
import { TARGET_HOURS, askedGrant, durationsFor, incidentIdOf, inputOf, isEmergency, narrowerGrant, narrowerReason, preview } from "./rules.ts"
import { seedState } from "./state.ts"
import { addDays, addHours, daysBetween, lengthOf, nextWorkingDay } from "./time.ts"

/** The new state, or one plain sentence that says why the action is not allowed. */
type Out = AppState | string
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
/** "" when the viewer may decide this request now, else the reason they may not. */
function whyNotDecide(s: AppState, r: AccessRequest): string {
  if (!DECIDING.includes(r.status)) return "This request is not waiting for a decision."
  if (s.viewer === r.requester) return "Nobody decides their own request."
  if (r.waitingOn !== s.viewer) return `Only ${r.waitingOn} can decide this request now.`
  if (r.decidedBy.includes(s.viewer)) return "You already decided another step of this request. Someone else must decide this step."
  return ""
}
const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
const keyName = (r: AccessRequest) => `${slug(r.tool)}-${slug(r.purpose).split("-").slice(0, 3).join("-").slice(0, 24).replace(/-$/, "") || "key"}-${r.id}`
const stop = (text: string) => text.trim().replace(/\.+$/, "")

function issueKey(s: AppState, r: AccessRequest, grant: Grant): { state: AppState; key: KeyRecord } {
  const traits = traitsOf(actionsForScopes(r.tool, r.asked.scopes))
  const len = lengthOf(grant.duration)
  const id = `K-${pad(Math.max(...s.keys.map((k) => num(k.id))) + 1)}`
  const key: KeyRecord = {
    id,
    tool: r.tool,
    name: keyName(r),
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
    lastUsedAt: "", // a new key has not been used
    dependsOn: "",
    duplicateOf: r.duplicateOf[0] ?? "",
    tier: r.tier,
    flag: isEmergency(r.tier) ? "emergency key, 4 hours" : "new key",
    status: "active",
    // An emergency key always ends 4 hours after issue, whatever the grant says.
    expiresAt: isEmergency(r.tier) ? addHours(s.now, 4) : addDays(s.now, len?.days ?? durationsFor(r.tier)[0].days),
    claim: "not_needed",
    claimWith: "",
    pausedAt: "",
    history: [{ at: s.now, actor: "Keybot", text: `Issued to ${r.requester} for request ${r.id}.` }],
  }
  return { state: { ...s, keys: [...s.keys, key] }, key }
}

const emergencyNotices = (r: AccessRequest, keyId: string): Note[] => [
  ...adminsOf(r.tool).map((to) => ({ to, kind: "emergency_notice" as const, text: `Emergency ${r.tool} key ${keyId} for ${r.requester}, incident ${incidentIdOf(r.incidentLink)}. It ends in 4 hours. You can turn it off now.`, requestId: r.id, keyIds: [keyId] })),
  { to: "#security-review", kind: "emergency_notice", text: `Emergency ${r.tool} key ${keyId} for ${r.requester}, incident ${incidentIdOf(r.incidentLink)}. ${r.security} reviews it the next working day.`, requestId: r.id, keyIds: [keyId] },
]

/** Issue the key and finish a request. */
/** Tier 3 was announced in #security-review, so the channel also hears how it ended. */
const closing = (r: AccessRequest, result: string): Note[] => (r.tier === "3" ? [{ to: "#security-review", kind: "info", text: `${r.id} (${r.tool}, Tier 3) ${result}.`, requestId: r.id }] : [])

function finish(s: AppState, r: AccessRequest, grant: Grant, actor: string, text: string): AppState {
  const { state, key } = issueKey(s, r, grant)
  const live = isEmergency(r.tier)
  const next: AccessRequest = logReq(state, { ...r, status: live ? "emergency_live" : "ready", waitingOn: "", stageSince: state.now, granted: grant, issuedKeyId: key.id, expiresAt: key.expiresAt, reviewDueAt: live ? nextWorkingDay(state.now) : "" }, actor, `${text} Key ${key.id} issued.`)
  const notes: Note[] = live
    ? [{ to: r.requester, kind: "emergency_granted", text: `Your emergency ${r.tool} key ${key.id} is ready.`, requestId: r.id, keyIds: [key.id] }, ...emergencyNotices(next, key.id)]
    : [{ to: r.requester, kind: "outcome", text: `Your ${r.tool} request ${r.id} is approved. ${grant === r.asked ? "You got what you asked for." : `You got less than you asked for: ${grant.sentence}`} Key ${key.id} is ready and you own it.`, requestId: r.id, keyIds: [key.id] }, ...closing(r, `approved by ${actor}. Key ${key.id} issued`)]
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
    toolAdmin: p.decider === "Auto-approve" ? "" : p.decider === "Self-serve, 4 hours" ? decidersFor(draft.tool, draft.requester).decider : p.decider,
    backupToolAdmin: p.backup,
    security: p.thenSecurity,
    duplicateOf: p.duplicates.map((k) => k.id),
    relatedKey: p.relatedKey,
    newKeyReason: draft.newKeyReason,
    submittedAt: s.now,
    stageSince: s.now,
    targetTime: p.targetTime,
    asked,
    // An emergency key lasts 4 hours, so there is no narrower grant to offer.
    narrower: isEmergency(p.tier) ? null : narrowerGrant(draft.tool, input.scopes, draft.target, asked.duration),
    decidedBy: [],
    toolAdminApproved: null,
    granted: null,
    declineReason: "",
    declineNextStep: "",
    issuedKeyId: "",
    expiresAt: "",
    reviewDueAt: "",
    movedFrom: "",
    history: [{ at: s.now, actor: draft.requester, text: `Asked to ${asked.can.map((c) => verbPhrase(c.text)).join("; ")} on ${draft.tool}.` }],
  }
}

/** The manager of the requester gets an FYI, and nothing to decide. */
const fyi = (r: AccessRequest): Note[] => {
  const to = managerOf(r.requester)
  return to && to !== r.requester ? [{ to, kind: "info", text: `FYI: ${r.requester} asked for a ${r.tool} key (request ${r.id}, ${r.tier === "1" || r.tier === "2" || r.tier === "3" ? `Tier ${r.tier}` : "emergency"}). You do not need to act.`, requestId: r.id }] : []
}

const notYours = (s: AppState, draft: RequestDraft) => (draft.requester !== s.viewer ? `This request is in the name of ${draft.requester}. Switch to ${draft.requester} to send it.` : "")
const BAD_FORM = "Fill in every required field on the form first."

function submit(s: AppState, draft: RequestDraft): Out {
  const no = notYours(s, draft)
  if (no) return no
  const r = buildRequest(s, draft, false)
  if (!r) return BAD_FORM
  const base = { ...s, requests: [...s.requests, r] }
  const card = (to: string, text: string): Note => ({ to, kind: "decision_card", text, requestId: r.id })
  if (r.tier === "1" && !r.toolAdmin) return post(finish(base, logReq(base, r, "Keybot", "Tier 1: approved at once, no person needed."), r.asked, "Keybot", "Approved at once."), fyi(r))
  if (r.tier === "Emergency") return post(finish(base, r, r.asked, "Keybot", `Emergency: granted at once on incident ${incidentIdOf(r.incidentLink)}.`), fyi(r))
  const waiting = r.tier === "Emergency plus admin approval" ? "with_oncall_admin" : "with_tool_admin"
  const next = logReq(base, { ...r, status: waiting, waitingOn: r.toolAdmin }, "Keybot", `Sent to ${r.toolAdmin}. Target: ${r.targetTime}.`)
  return post(setReq(base, next), [
    { to: r.requester, kind: "status", text: `Request ${r.id} for ${r.tool} is with ${r.toolAdmin}. Target: ${r.targetTime}.`, requestId: r.id },
    card(r.toolAdmin, waiting === "with_oncall_admin" ? `${r.requester} needs an emergency ${r.tool} key with admin scope. Approve within 15 minutes.` : `${r.requester} asks for a ${r.tool} key (Tier ${r.tier}). ${r.tierReason}`),
    ...fyi(r),
  ])
}

function askOwner(s: AppState, draft: RequestDraft): Out {
  const no = notYours(s, draft)
  if (no) return no
  const r = buildRequest(s, draft, true)
  if (!r) return BAD_FORM
  if (isEmergency(r.tier)) return "An emergency key is never shared. Make an emergency request instead."
  const key = s.keys.find((k) => r.duplicateOf.includes(k.id) && k.status === "active" && k.owner && k.owner !== r.requester && personByName(k.owner)?.status === "active")
  if (!key) return "No active key with an owner matches, so there is nobody to ask."
  const base = { ...s, requests: [...s.requests, logReq(s, { ...r, status: "with_key_owner", waitingOn: key.owner }, "Keybot", `A key already does this. Asked ${key.owner}, owner of ${key.id}, to add the service. No secret is shared.`)] }
  return post(base, [
    { to: key.owner, kind: "owner_ask", text: `${r.requester} (${r.team}) asks to add a service to ${key.id} ${key.name}, so it also posts to ${r.target}. Purpose: ${r.purpose}`, requestId: r.id, keyIds: r.duplicateOf },
    { to: r.requester, kind: "status", text: `Request ${r.id} is with ${key.owner}, owner of ${key.id}. No new key is made if they agree.`, requestId: r.id },
    ...fyi(r),
  ])
}

/** A new-key request for the tool admin, after the owner of the existing key said no or can no longer help. */
function toToolAdmin(s: AppState, r: AccessRequest, actor: string, log: string, reason: string, toRequester: string): AppState {
  const { decider, backup } = decidersFor(r.tool, r.requester)
  const next = logReq(s, { ...r, status: "with_tool_admin", waitingOn: decider, toolAdmin: decider, backupToolAdmin: backup, newKeyReason: reason, movedFrom: "", stageSince: s.now }, actor, log.replace("{to}", decider))
  return post(setReq(s, next), [
    { to: decider, kind: "decision_card", text: `${r.requester} asks for a new ${r.tool} key. A key already does this (${r.duplicateOf.join(", ")}) and ${reason.toLowerCase().replace(/\.$/, "")}.`, requestId: r.id },
    { to: r.requester, kind: "status", text: toRequester.replace("{to}", decider), requestId: r.id },
  ])
}

const ownsLiveMatch = (s: AppState, r: AccessRequest, person: string) => r.duplicateOf.some((id) => s.keys.some((k) => k.id === id && k.owner === person && k.status === "active"))

/** A request that waits on the owner of a key moves on when that owner no longer has the key alive. */
function recheckReuse(s: AppState): AppState {
  let out = s
  for (const r of s.requests) {
    if (r.status === "with_key_owner" && !ownsLiveMatch(out, r, r.waitingOn)) {
      out = toToolAdmin(out, r, "Keybot", "The key to reuse is gone or has a new owner. New-key request sent to {to}.", "The existing key is no longer available.", `The key you could reuse is no longer available. Your request is now with {to} as a new-key request.`)
    }
  }
  return out
}

function ownerReply(s: AppState, id: string, accept: boolean): Out {
  const r = s.requests.find((x) => x.id === id)
  if (!r) return "That request does not exist."
  if (r.status !== "with_key_owner") return "This request is not waiting for a key owner."
  if (s.viewer === r.requester) return "Nobody answers their own request."
  if (r.waitingOn !== s.viewer) return `Only ${r.waitingOn} can answer this request.`
  if (accept) {
    const key = r.duplicateOf.find((k) => s.keys.some((x) => x.id === k && x.owner === s.viewer && x.status === "active"))
    if (!key) return "You do not own an active key that matches, so you cannot add the service. Say no and the tool admin decides."
    const next = logReq(s, { ...r, status: "reused", waitingOn: "", stageSince: s.now }, s.viewer, `${s.viewer} will add the service to ${key}. No new key.`)
    return post(setReq(s, next), [{ to: r.requester, kind: "outcome", text: `${s.viewer} will add your service to ${key}. No new key is made.`, requestId: r.id, keyIds: [key] }])
  }
  return toToolAdmin(s, r, s.viewer, `${s.viewer} said no. New-key request sent to {to} with the duplicate flag.`, "The owner of the existing key said no.", `${s.viewer} said no. Your request is now with {to} as a new-key request.`)
}

function approve(s: AppState, id: string, which: "asked" | "narrower"): Out {
  const r = s.requests.find((x) => x.id === id)
  if (!r) return "That request does not exist."
  const why = whyNotDecide(s, r)
  if (why) return why
  if (which === "narrower" && !r.narrower) return "There is no narrower grant for this request. Approve as asked or decline."
  const grant = which === "narrower" ? r.narrower! : r.asked
  const actor = s.viewer
  const said = `${actor} approved ${which === "narrower" ? `the narrower grant. ${narrowerReason(r.target)}` : "as asked"}.`
  const decidedBy = [...new Set([...r.decidedBy, actor])]
  if (r.status === "with_oncall_admin") return finish(s, { ...r, decidedBy }, grant, actor, `${said} Emergency key.`)
  if (r.status === "with_security") {
    if (r.toolAdminApproved === "narrower" && which === "asked") {
      // Security may approve what the tool admin approved or less. More goes back, and the tool admin decides that step again.
      const back = logReq(s, { ...r, status: "with_tool_admin", waitingOn: r.toolAdmin, toolAdminApproved: null, movedFrom: "", decidedBy: r.decidedBy.filter((n) => n !== r.toolAdmin), stageSince: s.now }, actor, `${actor} wanted a wider grant than ${r.toolAdmin} approved. Back to ${r.toolAdmin}.`)
      return post(setReq(s, back), [{ to: r.toolAdmin, kind: "decision_card", text: `${actor} (security) wants to approve more than you did for ${r.requester}. Please decide again.`, requestId: r.id }])
    }
    return finish(s, { ...r, decidedBy }, grant, actor, said)
  }
  // The tool admin step. The person who really decided is stored, and security is somebody else.
  const nextSecurity = r.tier === "3" ? securityFor(r.requester, decidedBy) : ""
  if (!nextSecurity) return finish(s, { ...r, toolAdmin: actor, decidedBy, toolAdminApproved: which }, grant, actor, said)
  const next = logReq(s, { ...r, status: "with_security", waitingOn: nextSecurity, security: nextSecurity, toolAdmin: actor, movedFrom: "", decidedBy, toolAdminApproved: which, stageSince: s.now }, actor, `${said} Sent to ${nextSecurity} in security.`)
  return post(setReq(s, next), [
    { to: nextSecurity, kind: "decision_card", text: `${actor} (tool admin) approved ${which === "narrower" ? "the narrower grant" : "as asked"} for ${r.requester}'s ${r.tool} request. You decide last.`, requestId: r.id },
    { to: "#security-review", kind: "info", text: `${r.id} (${r.tool}, Tier 3) is with ${nextSecurity}.`, requestId: r.id },
    { to: r.requester, kind: "status", text: `Request ${r.id} passed ${actor} and is with ${nextSecurity} in security.`, requestId: r.id },
  ])
}

function decline(s: AppState, id: string, reason: string, nextStep: string): Out {
  const r = s.requests.find((x) => x.id === id)
  if (!r) return "That request does not exist."
  const why = whyNotDecide(s, r)
  if (why) return why
  if (!stop(reason)) return "Give a reason for the decline."
  if (!stop(nextStep)) return "Give the requester a next step."
  const why2 = stop(reason)
  const step = stop(nextStep)
  const next = logReq(s, { ...r, status: "declined", waitingOn: "", declineReason: why2, declineNextStep: step, stageSince: s.now }, s.viewer, `${s.viewer} declined. Reason: ${why2}.`)
  return post(setReq(s, next), [{ to: r.requester, kind: "outcome", text: `Your ${r.tool} request ${r.id} was declined. Reason: ${why2}. Next step: ${step}.`, requestId: r.id }, ...closing(r, `declined by ${s.viewer}`)])
}

/** An emergency key stopped by expiry or by hand. The review waits on the reviewer. */
function endEmergency(s: AppState, r: AccessRequest, why: string, turnedOffBy = ""): AppState {
  const next = logReq(s, { ...r, status: "emergency_ended", waitingOn: r.security, stageSince: s.now, reviewDueAt: nextWorkingDay(s.now) }, "Keybot", `${why} ${r.security} reviews it.`)
  return post(setReq(s, next), [
    { to: r.security, kind: "review_card", text: `Review the emergency ${r.tool} key of ${r.requester}, incident ${incidentIdOf(r.incidentLink)}.`, requestId: r.id, keyIds: [r.issuedKeyId] },
    { to: "#security-review", kind: "review_card", text: `${why} Review waits on ${r.security}.`, requestId: r.id, keyIds: [r.issuedKeyId] },
    ...(turnedOffBy && turnedOffBy !== r.requester ? [{ to: r.requester, kind: "emergency_notice" as const, text: `${turnedOffBy} turned off your emergency ${r.tool} key ${r.issuedKeyId}. ${r.security} reviews the grant the next working day.`, requestId: r.id, keyIds: [r.issuedKeyId] }] : []),
  ])
}

const isOpenClaim = (k: KeyRecord) => k.claim === "waiting" || k.claim === "escalated"
/** The owner, the person a claim goes to, a tool admin of the tool, or security. */
const canManage = (s: AppState, k: KeyRecord) => [k.owner, k.claimWith, ...(k.owner ? [] : [claimantOf(k.tool, k.createdBy, k.creatorStatus)])].includes(s.viewer) || adminsOf(k.tool).includes(s.viewer) || securityPeople.includes(s.viewer)
const MANAGE = "Only the owner, the person asked to claim it, a tool admin or security can change this key."

function turnOff(s: AppState, keyId: string): Out {
  const k = s.keys.find((x) => x.id === keyId)
  if (!k) return "That key does not exist."
  if (k.status === "off" || k.status === "expired") return "This key is already off."
  if (!canManage(s, k)) return MANAGE
  if (!k.owner && k.status === "paused") return "This key is already paused. It turns off by itself after 14 days, or you can turn it back on."
  // A key nobody owns is only paused, and never while it is in use or something depends on it.
  const pause = !k.owner && k.status === "active"
  if (pause && ((k.lastUsedAt !== "" && daysBetween(s.now, k.lastUsedAt) <= 7) || k.dependsOn)) return "Something used this key in the last 7 days or depends on it, and nobody owns it. Find an owner first."
  const closeClaim = isOpenClaim(k) ? { claim: "turned_off" as const, claimWith: "" } : {}
  const next = logKey(s, { ...k, ...closeClaim, status: pause ? "paused" : "off", pausedAt: pause ? s.now : k.pausedAt }, s.viewer, pause ? "Paused for 14 days, then turned off. Turn it back on to keep it." : "Turned off.")
  const out = setKey(s, next)
  const live = s.requests.find((r) => r.issuedKeyId === keyId && r.status === "emergency_live")
  return recheckReuse(live ? endEmergency(out, live, `${s.viewer} turned off the emergency key ${keyId}.`, s.viewer) : out)
}

function turnOn(s: AppState, keyId: string): Out {
  const k = s.keys.find((x) => x.id === keyId)
  if (!k) return "That key does not exist."
  if (k.status !== "paused") return "Only a paused key can be turned back on."
  if (!canManage(s, k)) return MANAGE
  const to = claimantOf(k.tool, k.createdBy, k.creatorStatus)
  // A key that still has no owner goes back to the claim list.
  const reopen = !k.owner && to ? { claim: "waiting" as const, claimWith: to } : {}
  const out = setKey(s, logKey(s, { ...k, ...reopen, status: "active", pausedAt: "" }, s.viewer, `Turned back on.${reopen.claim ? ` Claim sent to ${to}.` : ""}`))
  return reopen.claim ? post(out, [{ to, kind: "claim", text: `${k.id} ${k.name} is on again and still has no owner. Keep it, turn it off, or say it is not yours.`, keyIds: [k.id] }]) : out
}

function setOwner(s: AppState, keyId: string, owner: string): Out {
  const k = s.keys.find((x) => x.id === keyId)
  const p = personByName(owner)
  if (!k) return "That key does not exist."
  if (!p || p.status !== "active") return "Choose a person who still works here."
  if (k.status === "off" || k.status === "expired") return "This key is off, so it cannot get an owner."
  if (!canManage(s, k)) return MANAGE
  // An open claim moves to the new owner. They still keep it, turn it off or say it is not theirs.
  const out = setKey(s, logKey(s, { ...k, owner, ...(isOpenClaim(k) ? { claimWith: owner } : {}) }, s.viewer, `Owner set to ${owner}.${isOpenClaim(k) ? ` Claim sent to ${owner}.` : ""}`))
  return recheckReuse(isOpenClaim(k) ? post(out, [{ to: owner, kind: "claim", text: `${s.viewer} made you the owner of ${k.id} ${k.name}. Add a purpose and an expiry to keep it, or turn it off.`, keyIds: [k.id] }]) : out)
}

function claimKeep(s: AppState, keyId: string, purpose: string, days: number): Out {
  const k = s.keys.find((x) => x.id === keyId)
  if (!k) return "That key does not exist."
  if (k.status === "off" || k.status === "expired") return "This key is off. Nobody can keep it."
  if (k.claimWith !== s.viewer || !isOpenClaim(k)) return "This key is not waiting for your answer."
  if (!purpose.trim()) return "Say what the key is for."
  if (days !== 30 && days !== 90) return "Choose 30 or 90 days."
  const mgr = managerOf(s.viewer)
  return setKey(s, logKey(s, { ...k, owner: s.viewer, purpose: purpose.trim(), fallbackOwner: k.fallbackOwner || mgr, expiresAt: addDays(s.now, days), claim: "kept", claimWith: "", status: "active", pausedAt: "" }, s.viewer, `Kept. Purpose added, expires in ${days} days.`))
}

function claimNotMine(s: AppState, keyId: string): Out {
  const k = s.keys.find((x) => x.id === keyId)
  if (!k) return "That key does not exist."
  if (k.status === "off" || k.status === "expired") return "This key is off, so there is nothing to answer."
  if (k.claimWith !== s.viewer || !isOpenClaim(k)) return "This key is not waiting for your answer."
  // Not mine goes to the tool admin. A tool admin who says it goes to security. Security has nowhere left.
  const admins = adminsOf(k.tool)
  const to = admins.includes(s.viewer) ? securityFor("", [s.viewer]) : admins[0]
  if (!to || securityPeople.includes(s.viewer)) return "Security is the last stop. Keep the key, give it an owner or turn it off."
  return post(setKey(s, logKey(s, { ...k, claim: "escalated", claimWith: to }, s.viewer, `Not mine. Sent to ${to}.`)), [{ to, kind: "claim", text: `${s.viewer} says ${k.id} ${k.name} is not theirs. Please keep it, find an owner, or turn it off.`, keyIds: [k.id] }])
}

function markReviewed(s: AppState, id: string): Out {
  const r = s.requests.find((x) => x.id === id)
  if (!r) return "That request does not exist."
  if (r.status !== "emergency_ended") return "Only an emergency whose key has ended can be reviewed."
  if (s.viewer === r.requester) return "Nobody reviews their own emergency."
  if (r.waitingOn !== s.viewer) return `Only ${r.waitingOn} can review this emergency.`
  // The review cannot close while the related key is alive and has no owner.
  const rel = s.keys.find((k) => k.id === r.relatedKey)
  if (rel && !rel.owner && (rel.status === "active" || rel.status === "paused")) return `Give ${rel.id} an owner or turn it off first. The review cannot close while it has no owner.`
  return post(setReq(s, logReq(s, { ...r, status: "reviewed", waitingOn: "", stageSince: s.now }, s.viewer, `${s.viewer} reviewed the emergency grant.`)), [{ to: "#security-review", kind: "info", text: `${r.id} reviewed by ${s.viewer}.`, requestId: r.id }])
}

const WAITING = ["with_tool_admin", "with_security", "with_key_owner", "with_oncall_admin", "emergency_ended"]
/** When the person who has the request must answer. After this it moves on. The screens use it too, so they show the real limit. */
export function deadline(r: AccessRequest): string {
  if (r.status === "emergency_ended") return nextWorkingDay(r.stageSince)
  if (r.status === "with_key_owner") return addHours(r.stageSince, TARGET_HOURS["2"])
  return addHours(r.stageSince, TARGET_HOURS[r.tier === "1" ? "2" : r.tier]) // a Tier 1 request only waits when it is a new-key request
}

/** Ends emergency keys, pauses that ran out, and other keys whose time is up. */
function expire(s: AppState): AppState {
  let out = s
  for (const k of s.keys) {
    if (k.status === "active" && k.expiresAt && k.expiresAt <= s.now) out = setKey(out, logKey(out, { ...k, status: "expired" }, "Keybot", "Expired."))
    else if (k.status === "paused" && !k.owner && k.pausedAt && addDays(k.pausedAt, 14) <= s.now) out = setKey(out, logKey(out, { ...k, status: "off" }, "Keybot", "Paused for 14 days with no owner. Turned off."))
  }
  for (const r of s.requests) if (r.status === "emergency_live" && r.expiresAt <= s.now) out = endEmergency(out, r, `Emergency key ${r.issuedKeyId} for ${r.requester} expired.`)
  return recheckReuse(out)
}

/** Every waiting request whose target has passed moves one step toward its backup. */
function escalate(s: AppState): AppState {
  let out = s
  for (const r of s.requests) {
    if (!WAITING.includes(r.status) || deadline(r) > s.now) continue
    let to = ""
    let status = r.status
    if (r.status === "with_key_owner") {
      to = decidersFor(r.tool, r.requester).decider
      status = "with_tool_admin"
    } else if (r.status === "with_tool_admin" || r.status === "with_oncall_admin") {
      const chain = [r.toolAdmin, r.backupToolAdmin, securityFor(r.requester, r.decidedBy)].filter((n, i, a) => n && n !== r.requester && a.indexOf(n) === i)
      to = chain[chain.indexOf(r.waitingOn) + 1] ?? ""
    } else if (r.status === "with_security" || r.status === "emergency_ended") {
      to = securityFor(r.requester, [r.waitingOn, ...r.decidedBy])
    }
    if (!to || to === r.waitingOn) continue
    const keepSecurity = r.status === "with_security" || r.status === "emergency_ended" ? { security: to } : {}
    const next = logReq(out, { ...r, status, waitingOn: to, movedFrom: r.waitingOn, toolAdmin: r.status === "with_key_owner" ? to : r.toolAdmin, ...keepSecurity, stageSince: out.now }, "Keybot", `Target time passed. Moved from ${r.waitingOn} to ${to}.`)
    out = post(setReq(out, next), [{ to, kind: next.status === "emergency_ended" ? "review_card" : "decision_card", text: `${r.requester}'s ${r.tool} request ${r.id} moved to you because ${r.waitingOn} did not act in time.`, requestId: r.id }])
  }
  return out
}

function advance(s: AppState, to: "target_passed" | "next_working_day"): AppState {
  let now: string
  if (to === "next_working_day") now = nextWorkingDay(s.now)
  else {
    // The clock goes to the real target of the request that has waited longest. With nothing to wait for it moves 2 hours, under the 4 hour emergency key.
    const next = s.requests.filter((r) => WAITING.includes(r.status)).map(deadline).filter((d) => d > s.now).sort()[0]
    now = next ?? addHours(s.now, 2)
  }
  return expire(escalate({ ...s, now }))
}

export function step(state: AppState, action: Action): Out {
  switch (action.type) {
    case "view_as": {
      if (!personByName(action.person)) return "Choose a person from the list."
      // A draft in someone else's name would let the new viewer send it.
      return { ...state, viewer: action.person, draft: state.draft && state.draft.requester !== action.person ? null : state.draft }
    }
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
}

/** Ask the core before showing a button. It runs the reducer itself, so the answer is never a second copy of the rules. */
export function canDo(state: AppState, action: Action): { ok: true } | { ok: false; reason: string } {
  const out = step(state, action)
  return typeof out === "string" ? { ok: false, reason: out } : { ok: true }
}

export function reduce(state: AppState, action: Action): AppState {
  const out = step(state, action)
  return typeof out === "string" ? state : out
}
