import type { AccessRequest, AppState, KeyRecord, Message, Preset, RequestDraft } from "../types.ts"
import { catalog } from "./catalog.ts"
import { adminsOf, claimantOf, peopleRows, personByName, seed, START, tools } from "./data.ts"
import { daysBetween, parseIso } from "./time.ts"

export { catalog, tools }
export const people = peopleRows.map(({ name, team, role, manager, status }) => ({ name, team, role, manager, status }))

export function emptyDraft(requester: string): RequestDraft {
  return { requester, tool: "", actionIds: [], target: "", purpose: "", duration: "90 days", fallbackOwner: personByName(requester)?.manager ?? "", productionDown: false, incidentLink: "", newKeyReason: "" }
}

// duration is set here when the data text is not one of the fixed choices.
const presetOf = (id: Preset["id"], title: string, summary: string, actionIds: string[], duration?: string): Preset => {
  const r = seed.table_b.find((x) => x.request_id === id)!
  return {
    id,
    title,
    summary,
    draft: { requester: r.requester, tool: r.tool, actionIds, target: r.target, purpose: r.purpose, duration: duration ?? r.duration, fallbackOwner: r.manager, productionDown: r.urgency === "emergency", incidentLink: r.incident_link, newKeyReason: "", presetId: id },
  }
}
export const presets: Preset[] = [
  presetOf("R-001", "Read sales numbers", "Low risk, so the key is ready at once. The form also shows a key you own and do not use.", ["salesforce-opportunities"]),
  presetOf("R-002", "Admin on the whole org", "Too broad to move 6 repos. The people who decide get a narrower choice.", ["github-org-admin"], "14 days"),
  presetOf("R-003", "Post to #deploys", "Two keys already do this. Ask the owner to add your service, with no new key.", ["slack-post", "slack-channels"]),
  presetOf("R-004", "Production is down", "A key for 4 hours, now. Security reviews it the next working day.", ["stripe-webhooks"]),
]

/** Seed keys. Claims go to the creator, or to the first tool admin when the creator left. */
function seedKeys(): KeyRecord[] {
  return seed.table_a.map((r) => {
    const claimWith = r.owner ? "" : claimantOf(r.tool, r.created_by, r.creator_status)
    return {
      id: r.key_id,
      tool: r.tool,
      name: r.key_name,
      scopes: r.scopes,
      target: r.target,
      orgWide: r.org_wide === "yes",
      accessLevel: r.access_level,
      sensitivity: r.data_sensitivity,
      environment: r.environment,
      purpose: r.purpose,
      createdBy: r.created_by,
      creatorStatus: r.creator_status,
      owner: r.owner,
      fallbackOwner: "",
      createdAt: r.created_at,
      lastUsedAt: r.last_used_at,
      dependsOn: r.depends_on,
      duplicateOf: r.duplicate_of,
      tier: r.tier as KeyRecord["tier"],
      flag: r.flag,
      status: "active",
      expiresAt: "",
      claim: r.owner ? "not_needed" : "waiting",
      claimWith,
      claimSince: claimWith ? START : "",
      claimDue: "",
      handoverFrom: "",
      pausedAt: "",
      renewal: "",
      renewalWith: "",
      renewalBy: "",
      renewalRefused: false,
      remindersSent: [],
      graceUntil: "",
      history: [
        { at: `${r.created_at}T09:00:00`, actor: r.created_by, text: `Created by ${r.created_by}.` },
        ...(r.creator_status === "left" ? [{ at: START, actor: "Keybot", text: `${r.created_by} left Kestrel.${r.owner ? "" : " Nobody owns this key."}` }] : []),
        ...(claimWith ? [{ at: START, actor: "Keybot", text: `Claim sent to ${claimWith}.` }] : []),
      ],
    }
  })
}

export function seedState(): AppState {
  const keys = seedKeys()
  const byPerson = new Map<string, string[]>()
  for (const k of keys) if (k.claimWith) byPerson.set(k.claimWith, [...(byPerson.get(k.claimWith) ?? []), k.id])
  const messages: Message[] = [...byPerson].map(([to, keyIds], i) => ({
    id: `M-${i + 1}`,
    to,
    at: START,
    kind: "claim",
    text: `${keyIds.length} ${keyIds.length === 1 ? "key needs" : "keys need"} an owner: ${keyIds.join(", ")}. Keep, turn off, or say it is not yours.`,
    keyIds,
  }))
  return { now: START, viewer: "Daniel Okafor", requests: [], keys, messages, left: [], draft: null }
}

/** Which hat a person wears, for the switcher and page access. */
export function rolesOf(person: string): { toolAdminOf: string[]; security: boolean; ownsKeys: boolean } {
  return {
    toolAdminOf: tools.filter((t) => adminsOf(t).includes(person)),
    security: personByName(person)?.team === "Security",
    ownsKeys: seed.table_a.some((k) => k.owner === person || (!k.owner && (k.creator_status === "active" ? k.created_by : adminsOf(k.tool)[0]) === person)),
  }
}

/** The role that decides, first. Tool admins decide, so the job title would mislead. */
export function roleLabel(person: string): string {
  const t = rolesOf(person).toolAdminOf
  if (!t.length) return personByName(person)?.role ?? ""
  return `${t.length > 1 ? `${t.slice(0, -1).join(", ")} and ${t[t.length - 1]}` : t[0]} tool admin`
}

const WAITING = ["with_tool_admin", "with_security", "with_key_owner", "with_oncall_admin"]
/** Requests, emergency reviews and claims waiting on this person. */
export function waitingOn(state: AppState, person: string): { requests: AccessRequest[]; reviews: AccessRequest[]; claims: KeyRecord[] } {
  return {
    requests: state.requests.filter((r) => r.waitingOn === person && WAITING.includes(r.status)),
    reviews: state.requests.filter((r) => r.waitingOn === person && r.status === "emergency_ended"),
    claims: state.keys.filter((k) => k.claimWith === person && (k.claim === "waiting" || k.claim === "escalated")),
  }
}

/** Messages in a direct chat with Keybot (person) or in a channel (starts with #), oldest first. */
export const messagesFor = (state: AppState, to: string): Message[] => state.messages.filter((m) => m.to === to)

/** Decline choices that fit this request, each with the next step the requester sees. */
export function declineReasons(state: AppState, request: AccessRequest): { reason: string; nextStep: string }[] {
  const out: { reason: string; nextStep: string }[] = []
  if (request.narrower) out.push({ reason: "Asks for more than the purpose needs", nextStep: "Edit the request to ask for less, for example only the repos or channels you need, then send it again." })
  const dup = state.keys.find((k) => k.id === request.duplicateOf[0])
  if (dup) out.push({ reason: "A key already does this", nextStep: `Ask the owner of ${dup.id}${dup.owner ? ` (${dup.owner})` : ""} to add your service. No new key is needed.` })
  out.push({ reason: "Missing detail on target or purpose", nextStep: "Edit the target and purpose, then send the request again." })
  out.push({ reason: "Not allowed for this tool", nextStep: `Talk to a ${request.tool} admin about another way to reach the same goal.` })
  return out
}

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`

/** For example "in 90 days", "tomorrow", "in 3 hours", "2 hours ago", "yesterday", "203 days ago", on the mock clock. Text that is not a date comes back unchanged. */
export function ago(state: AppState, iso: string): string {
  const then = parseIso(iso).getTime()
  if (!iso || Number.isNaN(then)) return iso
  const n = daysBetween(state.now, iso)
  if (n === 0) {
    if (iso.length === 10) return "today"
    const mins = Math.round((then - parseIso(state.now).getTime()) / 6e4)
    const m = Math.abs(mins)
    const span = m < 1 ? "" : m < 60 ? plural(m, "minute") : plural(Math.round(m / 60), "hour")
    return !span ? "now" : mins > 0 ? `in ${span}` : `${span} ago`
  }
  if (n === 1) return "yesterday"
  if (n === -1) return "tomorrow"
  return n > 0 ? `${n} days ago` : `in ${-n} days`
}

/** Version of the saved state. Raise it when the shape of AppState changes, so an old save is dropped. */
export const STATE_VERSION = 6
export const saveState = (state: AppState): string => JSON.stringify({ version: STATE_VERSION, state })
/** The saved state, or null when it is missing, broken or from another version. */
export function loadState(raw: string | null): AppState | null {
  try {
    const v = JSON.parse(raw ?? "null")
    return v?.version === STATE_VERSION && Array.isArray(v.state?.keys) && Array.isArray(v.state?.requests) ? v.state : null
  } catch {
    return null
  }
}
