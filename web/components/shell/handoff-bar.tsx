"use client"
import { ArrowRight, X } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { useStore } from "@/lib/store"
import type { AccessRequest } from "@/lib/types"

type Handoff = { person: string; text: string } | null

/** The request whose owner of the next step changed to someone else because of the last action. */
function findHandoff(before: AccessRequest[], after: AccessRequest[], viewer: string): Handoff {
  const old = new Map(before.map((r) => [r.id, r]))
  const changed = after.filter((r) => old.get(r.id) !== r)
  // A reset or clock jump changes many requests at once: that is not one handoff.
  if (changed.length === 0 || changed.length > 2) return null
  const r = changed.find((c) => c.waitingOn && c.waitingOn !== viewer)
  return r ? { person: r.waitingOn, text: `${r.id} now waits on ${r.waitingOn}.` } : null
}

/** Main way to follow a request: after an action, offer to become the next person. */
export function HandoffBar() {
  const { state, dispatch } = useStore()
  const [seen, setSeen] = useState(state.requests)
  const [viewer, setViewer] = useState(state.viewer)
  const [handoff, setHandoff] = useState<Handoff>(null)
  // Derived during render, not in an effect, so the bar shows in the same frame as the change.
  if (state.viewer !== viewer) { setViewer(state.viewer); setHandoff(null) }
  if (state.requests !== seen && (state.requests.length || seen.length)) {
    setSeen(state.requests)
    setHandoff(findHandoff(seen, state.requests, state.viewer) ?? handoff)
  }
  if (!handoff) return null
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-sidebar-accent px-4 py-2 text-sidebar-accent-foreground md:px-8">
      <p className="min-w-0 flex-1 font-medium">{handoff.text}</p>
      <Button size="sm" onClick={() => { dispatch({ type: "view_as", person: handoff.person }) }}>
        View as {handoff.person}
        <ArrowRight data-icon="inline-end" />
      </Button>
      <Button size="icon-sm" variant="ghost" aria-label="Dismiss" onClick={() => setHandoff(null)}><X /></Button>
    </div>
  )
}
