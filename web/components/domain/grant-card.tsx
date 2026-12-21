"use client"

import { useId } from "react"
import { RiskMark } from "./badges"
import { CheckList } from "./check-list"
import type { Grant } from "@/lib/types"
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
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className={cn("type-tag inline-flex h-[22px] items-center rounded-full px-2", selected ? "bg-ok-bg text-ok" : "bg-muted text-muted-foreground")}>{label}</span>
        {onSelect && (
          <span aria-hidden className={cn("motion-state size-[17px] rounded-full border-[1.5px] border-input", selected && "border-[5px] border-primary")} />
        )}
      </div>
      <h3 className="type-section mb-3">{title}</h3>
      {can.length > 0 && <CheckList warn={can.map((c) => !!c.risk)} can={can.map((c) => (c.risk ? <span key={c.text}>{c.text} <RiskMark risk={c.risk} /></span> : c.text))} cannot={grant.cannot ? [grant.cannot] : []} />}
      {codes.length > 0 && <p className="mt-3.5 flex flex-wrap gap-1.5 border-t pt-3 text-muted-foreground">{codes.map((c) => <span key={c} className="type-code rounded-chip bg-muted px-[5px] py-[1.5px] break-all">{c}</span>)}</p>}
    </>
  )
  const box = cn("motion-state block min-w-0 [overflow-wrap:anywhere] rounded-xl border bg-card p-4 shadow-card", selected && "border-primary shadow-[0_0_0_1px_var(--primary),0_2px_6px_#0d544614]", className)
  if (!onSelect) return <section aria-label={label} className={box}>{body}</section>
  return (
    <label className={cn(box, "relative cursor-pointer hover:border-input has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring has-[:disabled]:opacity-50", selected && "hover:border-primary")}>
      <input type="radio" name={name} checked={!!selected} onChange={onSelect} aria-describedby={about} className="peer sr-only" />
      <span className="sr-only">{label}: {title}</span>
      <span aria-hidden id={about}>{body}</span>
    </label>
  )
}
