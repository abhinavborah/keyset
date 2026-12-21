import type { AppState, Message } from "../types.ts"

const isCard = (m: Message) => m.kind === "renewal" || m.kind === "claim"

/**
 * The answer a card got, in the words of the key history. The person who got the card answers it, so the answer is
 * the first line by that person from the time of the card, before the next card for the same person and key.
 * With no such line, the text says what Keybot did next. A card with nothing after it shows the last line of the key.
 */
export function cardAnswer(s: AppState, m: Message, keyId: string): string {
  const h = s.keys.find((k) => k.id === keyId)?.history ?? []
  const at = s.messages.indexOf(m)
  const next = s.messages.find((x, i) => i > at && isCard(x) && x.to === m.to && x.keyIds?.includes(keyId))
  const window = h.filter((e) => e.at >= m.at && (!next || e.at < next.at))
  const own = window.find((e) => e.actor === m.to)
  if (own) return own.text
  const later = h.find((e) => e.actor === "Keybot" && e.at > m.at)
  if (!later) return h[h.length - 1]?.text ?? ""
  return /^No answer/.test(later.text) ? later.text : `No answer. ${later.text}`
}
