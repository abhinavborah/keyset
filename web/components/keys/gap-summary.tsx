"use client"

import { useEffect, useState } from "react"
import type { KeyRecord } from "@/lib/types"

/** Palette B: three steps of the risk red, dark to light, then grey. Colours come from the tokens in globals.css. */
const PALETTE = {
  both: "color-mix(in srgb, var(--risk) 55%, black)",
  ownerOnly: "var(--risk)",
  purposeOnly: "color-mix(in srgb, var(--risk) 75%, white)",
  complete: "color-mix(in srgb, var(--muted-foreground) 75%, white)",
}

/** The text under the Keys title: one line split in four groups that do not overlap, a legend, and why it matters. */
export function GapSummary({ keys }: { keys: KeyRecord[] }) {
  const [grown, setGrown] = useState(false)
  // The line grows once at load. Reduced motion removes the transition, so it just appears.
  useEffect(() => {
    const id = requestAnimationFrame(() => setGrown(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const noOwner = (k: KeyRecord) => !k.owner
  const noPurpose = (k: KeyRecord) => !k.purpose.trim()
  const groups = [
    { id: "both", n: keys.filter((k) => noOwner(k) && noPurpose(k)).length, label: "lack both", said: "lack both", color: PALETTE.both },
    { id: "owner", n: keys.filter((k) => noOwner(k) && !noPurpose(k)).length, label: "no owner", said: "have no owner", color: PALETTE.ownerOnly },
    { id: "purpose", n: keys.filter((k) => !noOwner(k) && noPurpose(k)).length, label: "no purpose", said: "have no purpose", color: PALETTE.purposeOnly },
    { id: "complete", n: keys.filter((k) => !noOwner(k) && !noPurpose(k)).length, label: "complete", said: "are complete", color: PALETTE.complete },
  ].filter((g) => g.n > 0)

  return (
    <div className="mt-1.5 max-w-[62ch]">
      <p className="type-read text-muted-foreground">A key nobody owns cannot be reviewed, renewed or switched off safely.</p>
      <div role="img" aria-label={groups.map((g) => `${g.n} ${g.said}`).join(", ")} className="mt-2 flex h-1 gap-0.5 overflow-hidden rounded-full">
        {groups.map((g) => (
          <span
            key={g.id}
            style={{ flex: `${g.n} 1 0`, background: g.color, transform: grown ? "scaleX(1)" : "scaleX(0)" }}
            className="origin-left rounded-full motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out"
          />
        ))}
      </div>
      <ul aria-hidden className="mt-1.5 flex flex-wrap gap-x-3 text-xs leading-4 text-muted-foreground">
        {groups.map((g) => (
          <li key={g.id} className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: g.color }} />
            <span className="font-medium tabular-nums text-foreground">{g.n}</span>
            {g.label}
          </li>
        ))}
      </ul>
    </div>
  )
}
