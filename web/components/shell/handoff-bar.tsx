"use client"
import { createContext, useContext, useEffect, useRef, useState } from "react"
import { securityPeople } from "@/lib/core/data.ts"
import { dayText } from "@/lib/core/time.ts"

import { X } from "lucide-react"
import { useRouter } from "next/navigation"

import { PersonAvatar } from "@/components/domain/person"
import { Button } from "@/components/ui/button"
import { reduce } from "@/lib/core/reducer.ts"
import { nextKeyDate, useStore } from "@/lib/store"
import type { AccessRequest, KeyRecord, Message } from "@/lib/types"

/**
 * after "clock" the mock clock moves to the next working day before the view changes.
 * "to" is the page to open after the view changes. "skip" is a key id: the clock moves to the first reminder of that key.
 * "then" is the bar to show after View as, when it is for the same person.
 */
type Handoff = { person: string; text: string; button?: string; clock?: boolean; to?: string; skip?: string; then?: Handoff } | null
type Seen = { requests: AccessRequest[]; keys: KeyRecord[]; messages: Message[]; now: string; left: string[] }

const ENDED = new Set(["ready", "reused", "declined", "emergency_live", "reviewed"])

/**
 * The request or claim whose next step moved to someone else because of the last action.
 * A request that ended shows what its requester sees. After an emergency grant the requester can skip to the review.
 */
const day = dayText

/** After a key is issued to its requester: skip to the first reminder. Not for an emergency key, and not for a key with no end date. */
function skipTo(r: AccessRequest, keys: KeyRecord[], now: string): Handoff {
  const k = keys.find((x) => x.id === r.issuedKeyId)
  if (r.status !== "ready" || !k || !k.expiresAt || !k.owner) return null
  return { person: r.requester, text: `${k.id} is ready. It ends on ${day(now, k.expiresAt)}.`, button: "Skip to its first reminder", skip: k.id, to: "/chat" }
}

/** A clock jump, a person who left, or a renewal sent on: the card that now asks someone else. */
function cardHandoff(before: Seen, after: Seen, viewer: string): Handoff | undefined {
  const moved = after.now > before.now || after.left.length > before.left.length
  if (after.now < before.now) return undefined
  const known = new Set(before.messages.map((m) => m.id))
  const fresh = after.messages.filter((m) => !known.has(m.id) && !m.to.startsWith("#") && ((m.kind === "renewal") || (m.kind === "claim" && moved)))
  if (fresh.length === 0) return undefined
  const m = fresh[0]
  const keys = (m.keyIds ?? []).map((id) => after.keys.find((k) => k.id === id)).filter((k): k is KeyRecord => !!k)
  const k = keys[0]
  if (!k) return undefined
  // A reminder names everyone it went to, also the viewer: a clock jump must change something on the page.
  if (m.kind === "renewal" && k.renewal === "reminded" && !k.graceUntil && !k.renewalBy) {
    const to = [...new Set(fresh.filter((x) => x.kind === "renewal" && x.keyIds?.includes(k.id)).map((x) => x.to))]
    const list = to.length > 1 ? `${to.slice(0, -1).join(", ")} and ${to[to.length - 1]}` : to[0]
    const text = `Reminder sent to ${list}. ${k.id} ends on ${day(after.now, k.expiresAt)}.`
    const other = to.find((n) => n !== viewer)
    return other ? { person: other, text, to: "/chat" } : { person: viewer, text, button: "Got it" }
  }
  // The person who acts is the viewer: the page shows it already.
  if (fresh.some((x) => x.to === viewer)) return null
  if (m.kind === "claim") {
    const text = keys.length > 1 ? `${keys.length} keys now wait on ${m.to}.` : after.left.length > before.left.length ? `${after.left[after.left.length - 1]} left. ${k.id} now waits on ${m.to}.` : `Nobody answered about ${k.id} in 7 days. It now waits on ${m.to}.`
    return { person: m.to, text, to: "/claims" }
  }
  const text = k.graceUntil && !k.renewalBy && k.renewalWith === m.to
    ? `${k.id} passed its end date and is in use. It works until ${day(after.now, k.graceUntil)}. ${m.to} renews it or turns it off.`
    : k.renewal === "with_admin" && k.renewalBy
      ? `${k.renewalBy} asked to renew ${k.id}. It waits on ${m.to}.`
      : k.renewal === "reminded"
        ? `A reminder for ${k.id} went to ${m.to}. It ends on ${day(after.now, k.expiresAt)}.`
        : `The renewal of ${k.id} waits on ${m.to}.`
  return { person: m.to, text, to: "/chat" }
}

/** A clock jump stopped keys. Rule 9: a key never stops without a message, so the bar says who was told. */
function endedHandoff(before: Seen, after: Seen, viewer: string): Handoff | undefined {
  if (after.now <= before.now) return undefined
  const was = new Map(before.keys.map((k) => [k.id, k]))
  const ended = after.keys.filter((k) => k.status === "expired" && was.get(k.id)?.status === "active")
  if (ended.length === 0) return undefined
  const known = new Set(before.messages.map((m) => m.id))
  const told = [...new Set(after.messages.filter((m) => !known.has(m.id) && !m.to.startsWith("#") && m.keyIds?.some((id) => ended.some((k) => k.id === id))).map((m) => m.to))]
  const names = told.filter((n) => !securityPeople.includes(n))
  const who = [...names, ...(told.length > names.length ? ["security"] : [])]
  const list = who.length > 1 ? `${who.slice(0, -1).join(", ")} and ${who[who.length - 1]}` : who[0]
  const text = `${ended.length === 1 ? `${ended[0].id} ended` : `${ended.length} keys ended`}.${list ? ` ${list} ${who.length > 1 ? "were" : "was"} told.` : ""}`
  const person = told.find((n) => n !== viewer)
  return person ? { person, text } : { person: viewer, text, button: "Got it" }
}

function findHandoff(before: Seen, after: Seen, viewer: string): Handoff {
  const gone = endedHandoff(before, after, viewer)
  if (gone) return gone
  const card = cardHandoff(before, after, viewer)
  if (card !== undefined) return card
  const oldReq = new Map(before.requests.map((r) => [r.id, r]))
  const changed = after.requests.filter((r) => oldReq.get(r.id) !== r)
  // A reset or clock jump changes many requests at once: that is not one handoff.
  if (changed.length > 0 && changed.length <= 2) {
    const ended = changed.find((c) => ENDED.has(c.status) && oldReq.get(c.id)?.status !== c.status)
    if (ended) {
      if (ended.requester !== viewer) {
        const what = ended.status === "declined" ? "was declined" : ended.status === "emergency_live" ? "key is live" : "is done"
        return { person: ended.requester, text: `${ended.id} ${what}. See what ${ended.requester} sees.`, then: skipTo(ended, after.keys, after.now) }
      }
      if (ended.status === "emergency_live" && ended.security) {
        return { person: ended.security, text: `${ended.id} key is live. Security reviews it the next working day.`, button: `Skip to the review as ${ended.security}`, clock: true }
      }
      return skipTo(ended, after.keys, after.now)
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
  const [seen, setSeen] = useState<Seen>({ requests: state.requests, keys: state.keys, messages: state.messages, now: state.now, left: state.left })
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
  // After View as, a bar that was made for this person stays, so the next step is one click away.
  if (state.viewer !== viewer) { setViewer(state.viewer); setHandoff(handoff?.then?.person === state.viewer ? handoff.then : null) }
  if (state.requests !== seen.requests || state.keys !== seen.keys || state.messages !== seen.messages) {
    const now: Seen = { requests: state.requests, keys: state.keys, messages: state.messages, now: state.now, left: state.left }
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
  const { state, dispatch } = useStore()
  const router = useRouter()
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
    if (handoff.person !== state.viewer) dispatch({ type: "view_as", person: handoff.person })
    if (handoff.skip) {
      // Each jump goes to the next key date, so the clock stops at the first reminder of this key.
      let s = state
      for (let i = 0; i < 12; i++) {
        const n = nextKeyDate(s)
        if (!n) break
        dispatch({ type: "advance", to: "next_key_date" })
        s = reduce(s, { type: "advance", to: "next_key_date" })
        if (n.keyId === handoff.skip && n.kind === "reminder") break
      }
    }
    if (handoff.to) router.push(handoff.to)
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
        <div className="flex items-center gap-3 border-t wash bg-ok-bg px-4 py-2.5 max-md:flex-wrap max-md:gap-x-3 max-md:gap-y-2 animate-in fade-in-0 slide-in-from-bottom-3 duration-300 ease-(--ease) md:px-[34px]">
          <PersonAvatar name={handoff.person} size={28} className="max-md:order-2" />
          <p className="type-label min-w-0 flex-1 break-words max-md:order-1 max-md:basis-full">{handoff.text}</p>
          <Button ref={go} size="sm" className="h-auto min-h-[29px] whitespace-normal py-1 text-left max-md:order-3 max-md:min-h-11 max-md:flex-1" onClick={viewAs}>{handoff.button ?? `View as ${handoff.person}`}</Button>
          <Button variant="ghost" size="icon-sm" className="max-md:order-4 max-md:size-11" aria-label="Dismiss" onClick={(e) => { if (!slip(e)) setHandoff(null) }}><X /></Button>
        </div>
      )}
    </div>
  )
}
