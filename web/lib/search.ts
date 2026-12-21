// One search rule for every list: words in any order, starts of words, one small typo, and related words.
// shortcut: a fixed list of related words, not a language model. Upgrade when real users search for words it misses.
const RELATED: Record<string, string> = {
  slack: "chat message channel notify",
  salesforce: "crm sales customer lead",
  github: "code repo repository git deploy",
  jira: "ticket issue task project",
  zendesk: "support ticket helpdesk customer",
  datadog: "monitoring metrics logs alert",
  pagerduty: "oncall incident alert pager",
  snowflake: "warehouse sql database analytics",
  stripe: "billing payment money invoice refund",
  google: "email gmail drive calendar docs",
  reliability: "sre infrastructure ops",
  finance: "money billing accounting budget",
  security: "infosec",
  engineer: "developer programmer",
  manager: "lead boss",
}

const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)

/** True when a and b differ by at most one letter added, missing, changed or swapped with its neighbour. */
function oneSlip(a: string, b: string): boolean {
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const x = a.slice(i), y = b.slice(i)
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
}

function wordScore(q: string, text: string[]): number {
  if (text.some((t) => t.startsWith(q))) return 1
  if (q.length >= 3 && text.some((t) => words(RELATED[t] ?? "").some((r) => r.startsWith(q)))) return 0.7
  if (q.length >= 3 && text.some((t) => t.includes(q))) return 0.5
  if (q.length >= 4 && text.some((t) => [-1, 0, 1].some((d) => t.length >= q.length + d && oneSlip(q, t.slice(0, q.length + d))))) return 0.3
  return 0
}

/** 0 for no match, up to 1 for the best. Every typed word must match. An empty search matches all. */
export function score(text: string, search: string): number {
  const all = words(text)
  return words(search).reduce((worst, q) => Math.min(worst, wordScore(q, all)), 1)
}
