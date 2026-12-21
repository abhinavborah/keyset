import { tools } from "@/lib/store"

/** What a plain message gets back. Keybot does not read free text: it points to what it can do, and says so. */
export type Offer = { kind: "form"; tool?: string } | { kind: "keys" }
export type Reply = { text: string; offer?: Offer }

export const COMMANDS = [
  { slug: "newkey", label: "New key", hint: "Ask for a key" },
  { slug: "mykeys", label: "My keys", hint: "See the keys you own" },
] as const
export type Command = (typeof COMMANDS)[number]["slug"]

/** Parses "/new key github" or "/mykeys". Null when the text is not a command. */
export function parseCommand(text: string): { cmd: Command; arg: string } | null {
  const m = text.trim().match(/^\/(new\s*key|my\s*keys?)\b\s*(.*)$/i)
  if (!m) return null
  return { cmd: m[1].toLowerCase().startsWith("new") ? "newkey" : "mykeys", arg: m[2].trim() }
}

/** The tool a word names, by full name or by its start. */
export function toolNamed(word: string): string | undefined {
  const w = word.trim().toLowerCase()
  if (!w) return undefined
  return tools.find((t) => t.toLowerCase() === w) ?? tools.find((t) => t.toLowerCase().startsWith(w))
}

export function replyTo(text: string): Reply {
  const lower = text.toLowerCase()
  const tool = tools.find((t) => lower.includes(t.toLowerCase()))
  if (tool) return { text: `I can start a ${tool} key request. You pick what the key should do, and I show who decides.`, offer: { kind: "form", tool } }
  if (/\bmy keys?\b|\bkeys? (i|we) own\b/.test(lower)) return { text: "Your keys are in Keys. You can turn one off there.", offer: { kind: "keys" } }
  if (/\b(status|where|waiting|request)\b/.test(lower)) return { text: "Your open requests are above in this chat. Each one shows who has it now." }
  if (/\b(key|access|token)\b/.test(lower)) return { text: "I can start a key request for you.", offer: { kind: "form" } }
  return { text: "I do not read free text yet. I can start a key request or show your keys. Type / to see both." }
}
