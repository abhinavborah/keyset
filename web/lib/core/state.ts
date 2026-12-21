import type { AccessRequest, AppState, KeyRecord, Message, Preset, RequestDraft } from "../types.ts"
import { catalog } from "./catalog.ts"
import { adminsOf, peopleRows, personByName, seed, START, tools } from "./data.ts"
import { daysBetween } from "./time.ts"

export { catalog, tools }
export const people = peopleRows.map(({ name, team, role, manager, status }) => ({ name, team, role, manager, status }))

export function emptyDraft(requester: string): RequestDraft {
  return { requester, tool: "", actionIds: [], target: "", purpose: "", duration: "90 days", fallbackOwner: personByName(requester)?.manager ?? "", productionDown: false, incidentLink: "", newKeyReason: "" }
}

const presetOf = (id: Preset["id"], title: string, summary: string, actionIds: string[]): Preset => {
  const r = seed.table_b.find((x) => x.request_id === id)!
  return {
    id,
    title,
    summary,
    draft: { requester: r.requester, tool: r.tool, actionIds, target: r.target, purpose: r.purpose, duration: r.duration, fallbackOwner: r.manager, productionDown: r.urgency === "emergency", incidentLink: r.incident_link, newKeyReason: "", presetId: id },
  }
}
export const presets: Preset[] = [
  presetOf("R-001", "Routine read-only key", "Low risk. It is approved at once, and your own unused key is shown.", ["salesforce-opportunities"]),
  presetOf("R-002", "Broad access", "Org admin to move 6 repos. The tool admin and then security decide, and the grant comes back narrower.", ["github-org-admin"]),
  presetOf("R-003", "A key already does this", "Two keys already post to #deploys. Ask the owner to add the service, with no new key.", ["slack-post", "slack-channels"]),
  presetOf("R-004", "Production is down", "An incident key at once for 4 hours. Security reviews it the next working day.", ["stripe-webhooks"]),
]

/** Seed keys. Claims go to the creator, or to the first tool admin when the creator left. */
function seedKeys(): KeyRecord[] {
  return seed.table_a.map((r) => {
    const claimWith = r.owner ? "" : r.creator_status === "active" ? r.created_by : adminsOf(r.tool)[0]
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
  return { now: START, viewer: "Lucas Ferreira", requests: [], keys, messages, draft: null }
}

/** Which hat a person wears, for the switcher and page access. */
export function rolesOf(person: string): { toolAdminOf: string[]; security: boolean; ownsKeys: boolean } {
  return {
    toolAdminOf: tools.filter((t) => adminsOf(t).includes(person)),
    security: personByName(person)?.team === "Security",
    ownsKeys: seed.table_a.some((k) => k.owner === person || (!k.owner && (k.creator_status === "active" ? k.created_by : adminsOf(k.tool)[0]) === person)),
  }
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
  if (request.narrower) out.push({ reason: "Asks for more than the purpose needs", nextStep: "Accept the narrower grant, or ask again with a narrower scope." })
  const dup = state.keys.find((k) => k.id === request.duplicateOf[0])
  if (dup) out.push({ reason: "A key already does this", nextStep: `Ask the owner of ${dup.id}${dup.owner ? ` (${dup.owner})` : ""} to add your service. No new key is needed.` })
  out.push({ reason: "Missing detail on target or purpose", nextStep: "Reply with the target and purpose, then submit again." })
  out.push({ reason: "Not allowed for this tool", nextStep: `Talk to a ${request.tool} admin about another way to reach the same goal.` })
  return out
}

/** For example "today", "yesterday", "203 days ago", on the mock clock. */
export function ago(state: AppState, iso: string): string {
  const n = daysBetween(state.now, iso)
  return n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`
}
