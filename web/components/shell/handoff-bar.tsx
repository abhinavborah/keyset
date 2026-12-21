"use client"
import { createContext, useContext, useEffect, useRef, useState } from "react"

import { X } from "lucide-react"

import { PersonAvatar } from "@/components/domain/person"
import { Button } from "@/components/ui/button"
import { useStore } from "@/lib/store"
import type { AccessRequest, KeyRecord } from "@/lib/types"

/** after "clock" the mock clock moves to the next working day before the view changes. */
type Handoff = { person: string; text: string; button?: string; clock?: boolean } | null

const ENDED = new Set(["ready", "reused", "declined", "emergency_live", "reviewed"])

/**
 * The request or claim whose next step moved to someone else because of the last action.
 * A request that ended shows what its requester sees. After an emergency grant the requester can skip to the review.
 */
function findHandoff(before: { requests: AccessRequest[]; keys: KeyRecord[] }, after: { requests: AccessRequest[]; keys: KeyRecord[] }, viewer: string): Handoff {
  const oldReq = new Map(before.requests.map((r) => [r.id, r]))
  const changed = after.requests.filter((r) => oldReq.get(r.id) !== r)
  // A reset or clock jump changes many requests at once: that is not one handoff.
  if (changed.length > 0 && changed.length <= 2) {
    const ended = changed.find((c) => ENDED.has(c.status) && oldReq.get(c.id)?.status !== c.status)
    if (ended) {
      if (ended.requester !== viewer) {
        const what = ended.status === "declined" ? "was declined" : ended.status === "emergency_live" ? "key is live" : "is done"
        return { person: ended.requester, text: `${ended.id} ${what}. See what ${ended.requester} sees.` }
      }
      if (ended.status === "emergency_live" && ended.security) {
        return { person: ended.security, text: `${ended.id} key is live. Security reviews it the next working day.`, button: `Skip to the review as ${ended.security}`, clock: true }
      }
      return null
    }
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

/** A held Enter key must not press the new button. The second click of a double-click has detail 2 and is ignored too. */
const IGNORE_MS = 400

/**
 * The bar after an action: "R-002 now waits on Daniel Okafor" with the next person's avatar and View as.
 * It is the last row of the panel, in the normal flow, so it never covers a message box or a button.
 * The wrapper stays in the page, so a screen reader announces the text when it appears. The View as button takes focus,
 * so it is the next Tab stop. After View as, focus goes to the page heading.
 */
export function HandoffBar() {
  const { dispatch } = useStore()
  const handoff = useContext(Current)
  const setHandoff = useContext(SetCtx)
  const shownAt = useRef(0)
  const go = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!handoff) return
    shownAt.current = performance.now()
    go.current?.focus({ preventScroll: true })
  }, [handoff])
  const slip = (e: React.MouseEvent) => e.detail > 1 || (e.detail === 0 && performance.now() - shownAt.current < IGNORE_MS)
  const viewAs = (e: React.MouseEvent) => {
    if (!handoff || slip(e)) return
    if (handoff.clock) dispatch({ type: "advance", to: "next_working_day" })
    dispatch({ type: "view_as", person: handoff.person })
    // The new page content is drawn on the next frames. Then the heading is the focus target.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const h = document.querySelector<HTMLElement>("#content h1")
      if (!h) return
      h.tabIndex = -1
      h.focus({ preventScroll: true })
    }))
  }
  return (
    <div role="status" aria-live="polite" className="shrink-0">
      {handoff && (
        <div className="flex items-center gap-3 border-t wash bg-ok-bg px-4 py-2.5 animate-in fade-in-0 slide-in-from-bottom-3 duration-300 ease-(--ease) md:px-[34px]">
          <PersonAvatar name={handoff.person} size={28} />
          <p className="type-label min-w-0 flex-1 break-words">{handoff.text}</p>
          <Button ref={go} size="sm" className="h-auto min-h-[29px] whitespace-normal py-1 text-left max-md:min-h-11" onClick={viewAs}>{handoff.button ?? `View as ${handoff.person}`}</Button>
          <Button variant="ghost" size="icon-sm" className="max-md:size-11" aria-label="Dismiss" onClick={(e) => { if (!slip(e)) setHandoff(null) }}><X /></Button>
        </div>
      )}
    </div>
  )
}
