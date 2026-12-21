"use client"

import { useId } from "react"
import { RiskMark } from "./badges"
import { CheckList } from "./check-list"
import type { Grant } from "@/lib/types"
import { Frame, FramePanel, frameVariants } from "@/components/ui/frame"
import { cn } from "@/lib/utils"

/**
 * One grant as a card. With onSelect it is a real radio option (a native radio, visually hidden, so arrows and Space work);
 * give the options of one choice the same `name`. Without onSelect it is a read-only card.
 * label is the small tag ("Suggested", "As asked"). Items with a risk mark show a warning icon.
 */
export function GrantCard({ grant, label, selected, onSelect, name = "grant", className }: { grant: Grant; label: string; selected?: boolean; onSelect?: () => void; name?: string; className?: string }) {
  const title = grant.title ?? grant.sentence
  const can = grant.can.filter((c) => c.text.toLowerCase() !== title.toLowerCase())
  // Only real permission names go in the code font. A grant written in words is already the title and the list.
  const codes = grant.scopes.split(/[;,]\s*/).filter((s) => s && !/\s/.test(s))
  const about = useId()
  const body = (
    <>
      <div className="flex h-10 items-center justify-between gap-2 px-3.5">
        <span className={cn("type-label inline-flex items-center gap-1.5", selected ? "text-primary" : "text-muted-foreground")}>{label}</span>
        {onSelect && (
          <span aria-hidden className={cn("motion-state size-[18px] rounded-full border-[1.5px] border-input bg-card", selected && "border-[5.5px] border-primary")} />
        )}
      </div>
      <FramePanel>
        <h3 className="type-section mb-3">{title}</h3>
        {can.length > 0 && <CheckList warn={can.map((c) => !!c.risk)} can={can.map((c) => (c.risk ? <span key={c.text}>{c.text} <RiskMark risk={c.risk} /></span> : c.text))} cannot={grant.cannot ? [grant.cannot] : []} />}
        {codes.length > 0 && <p className="mt-3.5 flex flex-wrap gap-1.5 border-t pt-3 text-muted-foreground">{codes.map((c) => <span key={c} className="type-code rounded-chip bg-muted px-[5px] py-[1.5px] break-all">{c}</span>)}</p>}
      </FramePanel>
    </>
  )
  const box = cn("motion-state min-w-0 pt-0", selected && "border-primary bg-selected shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_14%,transparent)]", className)
  if (!onSelect) return <Frame role="group" aria-label={label} className={box}>{body}</Frame>
  return (
    <label className={cn(frameVariants(), box, "relative cursor-pointer hover:border-input has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring has-[:disabled]:opacity-50", selected && "hover:border-primary")}>
      <input type="radio" name={name} checked={!!selected} onChange={onSelect} aria-describedby={about} className="peer sr-only" />
      <span className="sr-only">{label}: {title}</span>
      <span aria-hidden id={about} className="flex grow flex-col">{body}</span>
    </label>
  )
}
