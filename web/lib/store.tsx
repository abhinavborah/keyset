"use client"
import { createContext, useContext, useEffect, useReducer, useRef } from "react"
import type { Action, AppState } from "./types"
import { reduce } from "./core/reducer.ts"
import { loadState, saveState, seedState } from "./core/state.ts"

export { canDo } from "./core/reducer.ts"
export { canRenew, isHere, needsRenewalReason, nextKeyDate, renewalDays } from "./core/lifecycle.ts"
export { durationsFor } from "./core/rules.ts"
export { verbPhrase } from "./core/catalog.ts"
export { ago, catalog, declineReasons, emptyDraft, messagesFor, people, presets, roleLabel, rolesOf, tools, waitingOn } from "./core/state.ts"
export { scopeText } from "./core/catalog.ts"
export { preview as previewRequest } from "./core/rules.ts"

const KEY = "kestrel-prototype-state"
type Internal = Action | { type: "load"; state: AppState }
const Ctx = createContext<{ state: AppState; dispatch: (a: Action) => void } | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer((s: AppState, a: Internal) => (a.type === "load" ? a.state : reduce(s, a)), undefined, seedState)
  const ready = useRef(false)
  // Declared first, so on mount it sees ready false and does not overwrite the saved state with the seed.
  useEffect(() => {
    if (ready.current) sessionStorage.setItem(KEY, saveState(state))
  }, [state])
  // Load after mount, so the server page and the first browser render match.
  useEffect(() => {
    try {
      // A save from another version is dropped, so an old shape never loads broken.
      const saved = loadState(sessionStorage.getItem(KEY))
      if (saved) dispatch({ type: "load", state: saved })
      else sessionStorage.removeItem(KEY)
    } catch {
      // A broken saved state is ignored: the seed stays.
    }
    ready.current = true
  }, [])
  return <Ctx.Provider value={{ state, dispatch }}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error("useStore needs StoreProvider")
  return v
}
