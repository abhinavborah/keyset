// Seed data and small lookups. No React, so node --test can run it.
import seedJson from "../seed.json" with { type: "json" }

export interface KeyRow {
  key_id: string
  tool: string
  key_name: string
  scopes: string
  target: string
  org_wide: string
  access_level: string
  data_sensitivity: string
  environment: string
  purpose: string
  created_by: string
  creator_status: string
  owner: string
  created_at: string
  last_used_at: string
  depends_on: string
  duplicate_of: string
  tier: string
  flag: string
}
export interface RequestRow {
  request_id: string
  requester: string
  team: string
  manager: string
  tool: string
  scopes_requested: string
  target: string
  org_wide: string
  access_level: string
  data_sensitivity: string
  environment: string
  purpose: string
  duration: string
  urgency: string
  incident_link: string
  matched_existing_key: string
  related_key: string
  tier: string
  path: string
  decider: string
  second_decider: string
  outcome: string
  suggested_narrower_scope: string
}
export interface PersonRow {
  name: string
  team: string
  role: string
  manager: string
  status: string
  tools_admin: string
}

export const seed = seedJson as unknown as {
  table_a: KeyRow[]
  table_b: RequestRow[]
  stats: { as_of: string }
  people: PersonRow[]
  tool_admins: Record<string, string[]>
}

export const START = `${seed.stats.as_of}T09:00:00`
export const tools: string[] = Object.keys(seed.tool_admins)
export const peopleRows = seed.people
export const personByName = (n: string) => seed.people.find((p) => p.name === n)
const isActive = (n: string) => personByName(n)?.status === "active"
export const adminsOf = (tool: string): string[] => (seed.tool_admins[tool] ?? []).filter(isActive)
/** The person a claim goes to: the creator if still here, else the first tool admin. */
export const claimantOf = (tool: string, createdBy: string, creatorStatus: string): string => (creatorStatus === "active" ? createdBy : adminsOf(tool)[0] ?? "")
/** Manager of a person when the data has one and they are still here. */
export const managerOf = (name: string): string => {
  const m = personByName(name)?.manager ?? ""
  return m && isActive(m) ? m : ""
}
export const securityPeople = seed.people.filter((p) => p.team === "Security" && p.status === "active").map((p) => p.name)

/** Security person who acts on a request: the first one who is not the requester or already excluded. */
export function securityFor(requester: string, exclude: string[] = []): string {
  return securityPeople.find((n) => n !== requester && !exclude.includes(n)) ?? ""
}
/** Reviewer of an emergency grant. The data names Marcus Reid, so he is tried first. */
export function reviewerFor(requester: string): string {
  const order = ["Marcus Reid", ...securityPeople]
  return order.find((n) => securityPeople.includes(n) && n !== requester) ?? ""
}
/** Tool admins who may decide for this requester, in order. A tool admin never decides their own request. */
export function decidersFor(tool: string, requester: string): { decider: string; backup: string } {
  const list = adminsOf(tool).filter((a) => a !== requester)
  if (list.length === 0) return { decider: securityFor(requester), backup: "" }
  return { decider: list[0], backup: list[1] ?? securityFor(requester) }
}
export const isProdTool = (tool: string) => ["GitHub", "Salesforce", "Zendesk", "Datadog", "PagerDuty", "Snowflake", "Stripe"].includes(tool)
