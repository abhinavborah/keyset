import { reduce } from "@/lib/core/reducer.ts"
import { presets, seedState } from "@/lib/core/state.ts"
import type { AppState } from "@/lib/types"

/*
 * The states behind the product picture. They come from the real core, with the same actions as the app:
 * Lucas sends R-002, Daniel approves the narrower grant, Aisha approves. Daniel is the viewer in every step.
 * Built once, when the site is built. A change in the rules or the seed shows in the picture at the next build.
 */
const LUCAS = "Lucas Ferreira"
const DANIEL = "Daniel Okafor"
const AISHA = "Aisha Khan"

const must = (s: AppState, status: string, waiting: string): AppState => {
  const r = s.requests[0]
  // The reducer keeps the old state when it refuses an action, so check where the request really is.
  if (r.id !== "R-002" || r.status !== status || r.waitingOn !== waiting) throw new Error(`Product picture: expected R-002 ${status} waiting on "${waiting}", got ${r.id} ${r.status} "${r.waitingOn}"`)
  return s
}

const draft = presets.find((p) => p.id === "R-002")!.draft
const sent = reduce({ ...seedState(), viewer: LUCAS }, { type: "submit", draft })
const forDaniel = must(reduce(sent, { type: "view_as", person: DANIEL }), "with_tool_admin", DANIEL)
const forAisha = must(reduce(reduce(forDaniel, { type: "approve", requestId: "R-002", grant: "narrower" }), { type: "view_as", person: DANIEL }), "with_security", AISHA)
const asAisha = reduce(forAisha, { type: "view_as", person: AISHA })
const done = must(reduce(reduce(asAisha, { type: "approve", requestId: "R-002", grant: "narrower" }), { type: "view_as", person: DANIEL }), "ready", "")

/** Step 0: waits on Daniel. Step 1: waits on Aisha. Step 2: the key is ready. */
export const PICTURE_STATES: AppState[] = [forDaniel, forAisha, done]
