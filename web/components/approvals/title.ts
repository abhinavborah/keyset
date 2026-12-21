import { actionsForScopes, verbPhrase } from "../../lib/core/catalog.ts"
import type { AccessRequest, Grant } from "../../lib/types.ts"

const firstName = (name: string) => name.split(" ")[0]
const isEmergency = (r: Pick<AccessRequest, "tier" | "status">) => r.tier.startsWith("Emergency") || r.status.startsWith("emergency") || r.status === "reviewed"
const decided = (r: Pick<AccessRequest, "status">) => ["ready", "reused", "declined", "reviewed"].includes(r.status)

/** What the request does, as a verb phrase: "post messages as a bot in #deploys". */
export function whatPhrase(r: Pick<AccessRequest, "tool" | "scopes" | "target" | "asked">): string {
  const list = actionsForScopes(r.tool, r.asked.scopes || r.scopes)
  if (!list.length) return verbPhrase(r.asked.title ?? r.asked.sentence)
  const rank = { admin: 2, write: 1, read: 0 } as const
  const main = list.reduce((m, c) => (rank[c.accessLevel] > rank[m.accessLevel] ? c : m))
  const more = list.filter((c) => c !== main && rank[c.accessLevel] === rank[main.accessLevel]).length // lower levels are small helpers; the grant card lists them
  const label = verbPhrase(main.label.replace(/\(.*?\)/g, "").split(":")[0].trim())
    .replace(/^do anything in /, main.accessLevel === "admin" ? "admin on " : "do anything in ")
  const where = r.target.startsWith("#") ? ` in ${r.target}` : label.toLowerCase().includes(r.tool.toLowerCase()) ? "" : ` on ${r.tool}`
  return `${label}${where}${more ? `, plus ${more} more` : ""}`
}

/** The title of a request in normal English: "Amara wants to post messages as a bot in #deploys". */
export function requestTitle(r: AccessRequest): string {
  const who = firstName(r.requester)
  if (isEmergency(r)) return r.status === "with_oncall_admin" ? `${who} needs an emergency ${r.tool} key now` : `${who} got an emergency ${r.tool} key`
  const what = whatPhrase(r)
  if (what.startsWith("admin on ")) return `${who} ${decided(r) ? "asked for" : "wants"} ${what}`
  return `${who} ${decided(r) ? "asked to" : "wants to"} ${what}`
}

/** Same without the name, for a list row: "Post messages as a bot in #deploys". */
export function rowTitle(r: AccessRequest): string {
  if (isEmergency(r)) return `Emergency ${r.tool} key`
  const p = whatPhrase(r)
  return p.charAt(0).toUpperCase() + p.slice(1)
}

/** A grant with a title that says what the key can do. "Change access to Slack" becomes "Post messages as a bot in #deploys". */
export function shownGrant(g: Grant): Grant {
  const t = g.title
  if (!t || !g.can.length || !/^(Read|Change|Admin) access to |^\S+ access(,|$)/.test(t)) return g
  const tail = t.match(/, for .+$/)?.[0] ?? ""
  const more = g.can.length - 1
  return { ...g, title: `${g.can[0].text}${more ? `, plus ${more} more` : ""}${tail}` }
}
