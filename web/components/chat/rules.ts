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
    default:
      return false
  }
}

/** Mock-clock time for the gutter, with the day when it is not today. */
export const clockOf = (iso: string) => iso.slice(11, 16)
