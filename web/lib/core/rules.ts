import type { AppState, CatalogAction, Grant, KeyRecord, Preview, RequestDraft, Tier } from "../types.ts"
import { actionById, scopeText, splitScopes, traitsOf } from "./catalog.ts"
import { decidersFor, personByName, reviewerFor, securityFor } from "./data.ts"
import { daysBetween } from "./time.ts"

const SENSITIVE = ["customer", "payment", "employee", "source_code"]
// Scopes that create keys or are admin: always Tier 3. Port of BROAD_SCOPES in data/build_data.py.
const BROAD_SCOPES = ["admin:org", "admin.directory.user", "admin.directory.group", "api_keys:write"]

export interface TierInput {
  scopes: string[]
  accessLevel: string
  sensitivity: string
  orgWide: boolean
  emergency?: boolean
}
const needsAdmin = (i: TierInput) => i.accessLevel === "admin" || i.scopes.some((s) => BROAD_SCOPES.includes(s))

/** Port of tier_fn in data/build_data.py. The requester never sets a tier. */
export function tierOf(i: TierInput): Tier {
  if (i.emergency) return needsAdmin(i) ? "Emergency plus admin approval" : "Emergency"
  const sensitive = SENSITIVE.includes(i.sensitivity)
  if (needsAdmin(i) || i.orgWide || (i.accessLevel === "write" && sensitive)) return "3"
  return i.accessLevel === "write" || sensitive ? "2" : "1"
}

export function tierReason(i: TierInput, tier: Tier): string {
  if (tier === "Emergency") return "Production is down, so the key is granted at once for 4 hours and security reviews it next working day."
  if (tier === "Emergency plus admin approval") return "Production is down but the key needs admin scope, so the on-call tool admin must approve within 15 minutes."
  if (tier === "1") return "It only reads data that is not sensitive, and it does not reach the whole tool."
  if (tier === "2") return i.accessLevel === "write" ? "It changes data in the tool, so the tool admin decides." : "It reads sensitive data, so the tool admin decides."
  if (needsAdmin(i)) return "It has admin power in the tool, so the tool admin and then security decide."
  if (i.orgWide) return "It reaches everything in the tool, so the tool admin and then security decide."
  return "It changes sensitive data, so the tool admin and then security decide."
}

export const TARGET_TIME: Record<Tier, string> = {
  "1": "under 5 minutes",
  "2": "usually under 4 working hours",
  "3": "usually under 1 working day",
  Emergency: "instant",
  "Emergency plus admin approval": "15 minutes",
}
/** Hours a request may wait with one decider before it moves on. Working hours are counted as clock hours. */
/** Tier 1 with a live duplicate and a reason for a new key: a person decides, on the Tier 2 clock. */
export const tier1Review = (tier: Tier, duplicates: unknown[]) => tier === "1" && duplicates.length > 0

export const TARGET_HOURS: Record<Tier, number> = { "1": 0, "2": 4, "3": 24, Emergency: 0, "Emergency plus admin approval": 0.25 }
export const isEmergency = (t: Tier) => t === "Emergency" || t === "Emergency plus admin approval"

/** The only lengths a key can have, default first. Nothing is longer than the default, because the brief sets no way to ask for more. Emergency keys always last 4 hours, so they have no choice. */
export function durationsFor(tier: Tier): { days: number; label: string }[] {
  if (isEmergency(tier)) return []
  const days = tier === "3" ? [30, 14, 7] : [90, 60, 30, 14, 7]
  return days.map((d) => ({ days: d, label: `${d} days` }))
}

const scopeSet = (s: string) => new Set(splitScopes(s))

/** Port of dup_matches: same tool and target, requested scopes a subset. Off and expired keys do not count. */
export function dupMatches(keys: KeyRecord[], tool: string, target: string, scopes: string[], exclude?: string): KeyRecord[] {
  const want = new Set(scopes)
  const t = target.trim().toLowerCase()
  return keys.filter((k) => {
    if (k.id === exclude || k.tool !== tool || k.target.trim().toLowerCase() !== t || k.status === "off" || k.status === "expired") return false
    const have = scopeSet(k.scopes)
    return want.size > 0 && [...want].every((s) => have.has(s))
  })
}

/** The requester's own keys on this tool that nobody used for over 90 days. */
export const ownUnused = (state: AppState, requester: string, tool: string): KeyRecord[] =>
  state.keys.filter((k) => k.tool === tool && k.status === "active" && (k.createdBy === requester || k.owner === requester) && k.lastUsedAt !== "" && daysBetween(state.now, k.lastUsedAt) > 90)

/** Existing key the request relates to: for an emergency, an ownerless key that shares a scope; otherwise the requester's unused key. */
export function relatedKey(state: AppState, draft: RequestDraft, scopes: string[], emergency: boolean): string {
  if (emergency) return state.keys.find((k) => k.tool === draft.tool && !k.owner && k.status === "active" && splitScopes(k.scopes).some((s) => scopes.includes(s)))?.id ?? ""
  return ownUnused(state, draft.requester, draft.tool)[0]?.id ?? ""
}

export function selectedActions(draft: RequestDraft): CatalogAction[] {
  return draft.actionIds.flatMap((id) => actionById(id) ?? []).filter((c) => c.tool === draft.tool)
}

export function inputOf(draft: RequestDraft): TierInput | null {
  const actions = selectedActions(draft)
  if (!draft.tool || actions.length === 0) return null
  return { scopes: actions.flatMap((c) => c.scopes), ...traitsOf(actions), emergency: draft.productionDown }
}

export const joinScopes = (scopes: string[]) => scopes.join("; ")

const reposOf = (target: string) => {
  const n = target.match(/^\d+/)?.[0]
  return n ? `the ${n} named repos` : "the named repos"
}
const shortReposOf = (target: string) => (target.match(/^\d+/) ? `${target.match(/^\d+/)![0]} repos` : "the named repos")

/** Narrower grant for an org-admin ask. Counts come from the target text. It lasts 14 days, or less when less was asked. */
export function narrowerGrant(tool: string, scopes: string[], target: string, asked = "14 days"): Grant | null {
  if (tool !== "GitHub" || scopes.join() !== "admin:org") return null
  const days = Math.min(14, Number(asked.match(/^\d+/)?.[0] ?? 14))
  const duration = `${days} days`
  const repos = reposOf(target)
  return {
    can: [
      { text: `Change settings and permissions on ${repos}` },
      { text: "Create repos in the main org" },
      { text: `Delete ${repos} (repo admin allows this)`, risk: "high risk" },
    ],
    cannot: "Manage members, change org settings, or touch any other repo.",
    scopes: `admin on ${repos}; create repos in the main org`,
    target,
    duration,
    sentence: `Admin on ${repos} and the right to create repos in the main org, for ${duration}. No org admin.`,
    title: `Admin on ${shortReposOf(target)}, for ${duration}`,
  }
}
export const narrowerReason = (target: string) => `Org admin is not needed to move ${reposOf(target)}. It would reach every repo and every member.`

const TITLE_MAX = 45
const LEVEL_WORD = { read: "Read", write: "Change", admin: "Admin" }
/** Short noun phrase for a grant: what and where, plus the limit when it is one. */
function titleOf(tool: string, actions: CatalogAction[], limit: string): string {
  const t = traitsOf(actions)
  const suffix = limit ? `, for ${limit}` : ""
  const options = [
    t.accessLevel === "admin" && t.orgWide ? (tool === "GitHub" ? "Admin on the whole GitHub org" : `Admin on all of ${tool}`) : actions.length === 1 ? actions[0].label : "",
    `${LEVEL_WORD[t.accessLevel]} access to ${tool}`,
  ]
  const fit = options.find((o) => o && (o + suffix).length <= TITLE_MAX)
  return fit ? fit + suffix : `${tool} access${suffix}`.slice(0, TITLE_MAX).trim()
}

export function askedGrant(draft: RequestDraft, scopes: string[], tier: Tier): Grant {
  const can = scopeText(joinScopes(scopes), draft.target).map((s) => ({ text: s.text, ...(s.risk ? { risk: s.risk } : {}) }))
  const duration = isEmergency(tier) ? "4 hours" : draft.duration
  return {
    can,
    ...(isEmergency(tier) ? { cannot: `${tier === "Emergency" ? "It cannot have admin power or be renewed." : "It cannot be renewed."} If you need it longer, make a normal request.` } : {}),
    scopes: joinScopes(scopes),
    target: draft.target,
    duration,
    sentence: `${can.map((c) => c.text).join("; ")}. Target: ${draft.target}. Lasts ${duration}.`,
    title: titleOf(draft.tool, selectedActions(draft), isEmergency(tier) ? duration : ""),
  }
}

const empty = (v: string) => !v.trim()

/** The incident id in a link or in plain text, upper case, or "". Example: "INC-1042" or "https://x.example/incidents/inc-1042". */
export const incidentIdOf = (link: string): string => link.match(/INC-\d+/i)?.[0].toUpperCase() ?? ""

/** What the form shows live. `forReuse` skips the new-key reason, because asking the owner needs none. */
export function preview(state: AppState, draft: RequestDraft, forReuse = false): Preview {
  const input = inputOf(draft)
  const errors: Preview["errors"] = {}
  if (!draft.tool) errors.tool = "Choose a tool."
  else if (draft.actionIds.length === 0 || !input) errors.actionIds = "Choose at least one thing the key should do."
  if (empty(draft.target)) errors.target = "Say which channel, repo or object."
  if (empty(draft.purpose)) errors.purpose = "Give a one-sentence purpose."
  if (!draft.productionDown && empty(draft.duration)) errors.duration = "Say how long you need it."
  const fb = personByName(draft.fallbackOwner)
  if (!fb || fb.status !== "active" || state.left.includes(fb.name)) errors.fallbackOwner = "Choose an active person as fallback owner."
  else if (fb.name === draft.requester) errors.fallbackOwner = "The fallback owner must be someone else."
  if (draft.productionDown && !incidentIdOf(draft.incidentLink)) errors.incidentLink = "Give the incident id, such as INC-1042, or a link that holds it."

  const base: Preview = { tier: null, tierReason: "", decider: "", backup: "", thenSecurity: "", targetTime: "", duplicates: [], ownUnused: [], errors, relatedKey: "", durations: [] }
  if (!input) return base
  const tier = tierOf(input)
  const durations = durationsFor(tier)
  if (!isEmergency(tier) && !empty(draft.duration) && !durations.some((d) => d.label === draft.duration)) {
    errors.duration = `Pick ${durations.map((d) => d.label).join(", ")}. A Tier ${tier} key lasts at most ${durations[0].label}.`
  }
  const duplicates = dupMatches(state.keys, draft.tool, draft.target, input.scopes)
  if (duplicates.length > 0 && !isEmergency(tier) && !forReuse && empty(draft.newKeyReason)) errors.newKeyReason = "A key already does this. Say why you need a new one."
  const { decider, backup } = decidersFor(draft.tool, draft.requester)
  const common = { tier, tierReason: tierReason(input, tier), targetTime: TARGET_TIME[tier], duplicates, ownUnused: ownUnused(state, draft.requester, draft.tool), errors, durations, relatedKey: relatedKey(state, draft, input.scopes, isEmergency(tier)) }
  if (tier1Review(tier, duplicates) && !forReuse) {
    const why = `A key already does this (${duplicates.map((k) => k.id).join(", ")}), so the tool admin decides if a new one is needed.`
    return { ...base, ...common, tierReason: `${common.tierReason} ${why}`, targetTime: TARGET_TIME["2"], decider, backup }
  }
  if (tier === "1") return { ...base, ...common, decider: "Auto-approve" }
  if (tier === "Emergency") return { ...base, ...common, decider: "Self-serve, 4 hours", thenSecurity: reviewerFor(draft.requester) }
  if (tier === "Emergency plus admin approval") return { ...base, ...common, decider, backup, thenSecurity: reviewerFor(draft.requester) }
  return { ...base, ...common, decider, backup, thenSecurity: tier === "3" ? securityFor(draft.requester) : "" }
}
