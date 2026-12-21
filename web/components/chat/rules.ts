import { canRenew } from "@/lib/core/lifecycle.ts"
import { reduce } from "@/lib/core/reducer.ts"
import type { Action, AppState, Message } from "@/lib/types"

/** The core decides. An action is offered only when the core would accept it. */
export const allowed = (state: AppState, action: Action) => reduce(state, action) !== state

/** True while the message still asks the viewer for something. Counts and buttons both use it. */
export function isOpen(state: AppState, m: Message): boolean {
  const r = state.requests.find((x) => x.id === m.requestId)
  switch (m.kind) {
    case "decision_card":
      return !!r && allowed(state, { type: "approve", requestId: r.id, grant: "asked" })
    case "owner_ask":
      return !!r && allowed(state, { type: "owner_reply", requestId: r.id, accept: true })
    case "review_card":
      return !!r && r.status === "emergency_ended" && r.waitingOn === state.viewer
    case "claim":
      return (m.keyIds ?? []).some((id) => {
        const k = state.keys.find((x) => x.id === id)
        return !!k && k.claimWith === state.viewer && (k.claim === "waiting" || k.claim === "escalated")
      })
    case "renewal": {
      const id = m.keyIds?.[0]
      const k = state.keys.find((x) => x.id === id)
      // Only the newest card of a key asks. An older reminder is answered by the newer one.
      const at = state.messages.indexOf(m)
      const newer = state.messages.some((x, i) => i > at && x.kind === "renewal" && x.to === m.to && x.keyIds?.[0] === id)
      return !!k && !newer && canRenew(state, k) === ""
    }
    default:
      return false
  }
}

/** Mock-clock time for the gutter, with the day when it is not today. */
export const clockOf = (iso: string) => iso.slice(11, 16)

/** The renewal cards that still ask this person for an answer. */
export const openRenewals = (state: AppState, person: string): Message[] => {
  const as = { ...state, viewer: person }
  return state.messages.filter((m) => m.to === person && m.kind === "renewal" && isOpen(as, m))
}

/** The target time as a screen shows it. Tier 3 has two deciders and the time is for each of them. */
export const targetText = (tier: string, text: string) => {
  const limit = text.replace(/^usually /, "") // "usually under" reads as a goal, the app says limit
  return tier === "3" ? limit.replace(/(working day)$/, "$1 for each person") : limit
}
