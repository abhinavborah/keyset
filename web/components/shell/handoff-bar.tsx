"use client"
import { createContext, useContext, useEffect, useState } from "react"

import { X } from "lucide-react"

import { PersonAvatar } from "@/components/domain/person"
import { Button } from "@/components/ui/button"
import { useStore } from "@/lib/store"
import type { AccessRequest, KeyRecord } from "@/lib/types"

type Handoff = { person: string; text: string } | null

/** The request or claim whose next step moved to someone else because of the last action. */
function findHandoff(before: { requests: AccessRequest[]; keys: KeyRecord[] }, after: { requests: AccessRequest[]; keys: KeyRecord[] }, viewer: string): Handoff {
  const oldReq = new Map(before.requests.map((r) => [r.id, r]))
  const changed = after.requests.filter((r) => oldReq.get(r.id) !== r)
  // A reset or clock jump changes many requests at once: that is not one handoff.
  if (changed.length > 0 && changed.length <= 2) {
    const r = changed.find((c) => c.waitingOn && c.waitingOn !== viewer)
    if (r) return { person: r.waitingOn, text: `${r.id} now waits on ${r.waitingOn}.` }
  }
  const oldKey = new Map(before.keys.map((k) => [k.id, k]))
  const moved = after.keys.filter((k) => k.claimWith && k.claimWith !== viewer && oldKey.get(k.id)?.claimWith !== k.claimWith)
  if (moved.length === 1) return { person: moved[0].claimWith, text: `${moved[0].id} now waits on ${moved[0].claimWith}.` }
  return null
}

const Open = createContext(false)
const SetCtx = createContext<(h: Handoff) => void>(() => {})
const Current = createContext<Handoff>(null)

/** True while the handoff bar shows, so a screen can keep one primary button. */
export const useHandoffOpen = () => useContext(Open)

/**
 * Holds the handoff for the whole shell. The bar shows only what the last action caused:
 * a reset, a viewer change, another action or the first load clears it.
 */
export function HandoffProvider({ children }: { children: React.ReactNode }) {
  const { state } = useStore()
  const [seen, setSeen] = useState({ requests: state.requests, keys: state.keys })
  const [viewer, setViewer] = useState(state.viewer)
  const [handoff, setHandoff] = useState<Handoff>(null)
  // The saved state loads right after the first mount. That change is not an action. Every action starts
  // with a click or a key, so the bar stays off until the first one.
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    const on = () => setArmed(true)
    window.addEventListener("pointerdown", on, { capture: true, once: true })
    window.addEventListener("keydown", on, { capture: true, once: true })
    return () => { window.removeEventListener("pointerdown", on, true); window.removeEventListener("keydown", on, true) }
  }, [])
  // Derived during render, not in an effect, so the bar shows in the same frame as the change.
  if (state.viewer !== viewer) { setViewer(state.viewer); setHandoff(null) }
  if (state.requests !== seen.requests || state.keys !== seen.keys) {
    const now = { requests: state.requests, keys: state.keys }
    setSeen(now)
    setHandoff(armed ? findHandoff(seen, now, state.viewer) : null)
  }
  return (
    <Current.Provider value={handoff}>
      <SetCtx.Provider value={setHandoff}>
        <Open.Provider value={handoff !== null}>{children}</Open.Provider>
      </SetCtx.Provider>
    </Current.Provider>
  )
}

/**
 * The floating bar after an action: "R-002 now waits on Daniel Okafor" with the next person's avatar and View as.
 * It sits at the bottom centre of the panel, above an action bar. The shell sets --handoff-space while it shows,
 * and PageBody uses it as bottom padding, so the bar never covers a button.
 */
export function HandoffBar() {
  const { dispatch } = useStore()
  const handoff = useContext(Current)
  const setHandoff = useContext(SetCtx)
  if (!handoff) return null
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[88px] z-30 flex justify-center px-3">
      <div role="status" className="pointer-events-auto flex max-w-full flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border bg-card py-2 pr-2 pl-3 shadow-[0_8px_24px_#1c1b1822,0_1px_3px_#1c1b1814] animate-in fade-in-0 slide-in-from-bottom-2 duration-200">
        <PersonAvatar name={handoff.person} size={28} />
        <p className="type-label min-w-0 flex-1">{handoff.text}</p>
        <Button size="sm" className="max-md:h-11" onClick={() => dispatch({ type: "view_as", person: handoff.person })}>View as {handoff.person}</Button>
        <Button variant="ghost" size="icon-sm" className="max-md:size-11" aria-label="Dismiss" onClick={() => setHandoff(null)}><X /></Button>
      </div>
    </div>
  )
}
