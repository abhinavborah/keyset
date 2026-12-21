import type { KeyRecord } from "../../lib/types.ts"

export type Problem = { id: "owner" | "left" | "depends" | "paused"; text: string }

const IF_OFF = /\s+(goes empty\s+)?if turned off\.?$/i

/** What breaks, as one sentence. The seed text is either "X if turned off" or a plain statement of use. */
export function dependsSentence(text: string, lead = "If you turn it off, "): string {
  const t = text.trim().replace(/\.$/, "")
  if (IF_OFF.test(t)) {
    const rest = t.replace(/\s+if turned off$/i, "")
    // The seed text starts a sentence, so its first letter goes down, unless the word is a name such as "CI".
    const low = /^[A-Z][a-z]/.test(rest) ? rest.charAt(0).toLowerCase() + rest.slice(1) : rest
    return `${lead}${low.replace(/^revenue dashboard/, "the revenue dashboard")}.`
  }
  return `In use: ${t}.`
}

/** The same fact for a table cell: "If turned off, orders stay unpaid". No full stop. */
export const ifOffText = (text: string) => dependsSentence(text, "If turned off, ").replace(/\.$/, "")

/** Short title for the warning card. Never repeats the lines under it. */
export function problemTitle(k: KeyRecord): string {
  if (!k.owner) return k.dependsOn ? "No owner, and something depends on it" : "No owner"
  if (k.dependsOn) return "Something depends on it"
  if (k.creatorStatus === "left") return "Its maker has left Kestrel"
  return k.status === "paused" ? "Paused" : ""
}

/** One sentence per problem. Ended keys have none. */
export function problemsOf(k: KeyRecord): Problem[] {
  if (k.status === "off" || k.status === "expired") return []
  const out: Problem[] = []
  const left = k.creatorStatus === "left"
  if (!k.owner) {
    out.push({ id: "owner", text: left ? `${k.createdBy} made it and has left Kestrel, so nobody can renew or review it.` : "Nobody can renew or review it." })
  } else if (left) {
    out.push({ id: "left", text: `${k.createdBy} made it and has left Kestrel. ${k.owner} owns it now.` })
  }
  if (k.dependsOn) out.push({ id: "depends", text: dependsSentence(k.dependsOn) })
  if (k.status === "paused") out.push({ id: "paused", text: "It is paused. It turns off 14 days after the pause unless someone turns it back on." })
  return out
}
