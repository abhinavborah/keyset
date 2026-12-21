import { RiskMark } from "./badges"
import { scopeText } from "@/lib/store"
import type { Grant } from "@/lib/types"
import { cn } from "@/lib/utils"

function CanList({ items }: { items: { text: string; risk?: string }[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((c) => (
        <li key={c.text} className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="min-w-0 [overflow-wrap:anywhere]">{c.text}</span>
          {c.risk && <RiskMark risk={c.risk} />}
        </li>
      ))}
    </ul>
  )
}

/**
 * What a scope string lets a key do, in plain words, with risk marked.
 * Pass sensitivity (the key's data_sensitivity) so a key on a public target does not carry the "sensitive data" mark.
 */
export function ScopeList({ scopes, sensitivity }: { scopes: string; sensitivity?: string }) {
  const items = scopeText(scopes).map((s) => (sensitivity === "public" && s.risk === "sensitive data" ? { text: s.text } : s))
  return (
    <div className="space-y-1.5">
      <CanList items={items} />
      <p className="type-code break-words text-muted-foreground">{scopes}</p>
    </div>
  )
}

/** The short title of a grant. Falls back to the sentence until every grant has a title. */
const titleOf = (g: Grant) => g.title ?? g.sentence

function GrantColumn({ label, grant, tone, actions }: { label: string; grant: Grant; tone?: string; actions?: React.ReactNode }) {
  const title = titleOf(grant)
  // The list never repeats the title.
  const can = grant.can.filter((c) => c.text.toLowerCase() !== title.toLowerCase())
  return (
    <section aria-label={label} className={cn("min-w-0 [overflow-wrap:anywhere] space-y-3 py-4 md:pr-6", tone)}>
      <div>
        <p className="type-meta text-muted-foreground">{label}</p>
        <h4 className="type-section">{title}</h4>
      </div>
      {can.length > 0 && <CanList items={can} />}
      {grant.cannot && <p className="text-muted-foreground"><span className="type-label">Cannot:</span> {grant.cannot}</p>}
      <dl className="grid grid-cols-[4.5rem_1fr] gap-x-2 gap-y-1">
        <dt className="type-meta text-muted-foreground">Target</dt>
        <dd>{grant.target}</dd>
        <dt className="type-meta text-muted-foreground">Time</dt>
        <dd>{grant.duration}</dd>
        <dt className="type-meta text-muted-foreground">Scopes</dt>
        <dd className="type-code break-words">{grant.scopes}</dd>
      </dl>
      {actions && <div className="flex flex-wrap gap-2 pt-1">{actions}</div>}
    </section>
  )
}

/**
 * What was asked next to the narrower grant: the id in the gutter, two columns under one ink rule, no box.
 * The suggested side has the paper fill. askedActions and narrowerActions put the buttons inside each column.
 */
export function GrantCompare({ asked, narrower, id, askedActions, narrowerActions }: { asked: Grant; narrower: Grant | null; id?: string; askedActions?: React.ReactNode; narrowerActions?: React.ReactNode }) {
  return (
    <div className={cn("grid border-t border-t-foreground", id ? (narrower ? "md:grid-cols-[var(--gutter)_1fr_1fr]" : "md:grid-cols-[var(--gutter)_1fr]") : narrower && "md:grid-cols-2")}>
      {id && <p className="type-id pt-4 text-muted-foreground md:pt-[19px]">{id}</p>}
      <GrantColumn label="Asked" grant={asked} actions={askedActions} />
      {narrower && <GrantColumn label="Narrower, suggested" grant={narrower} actions={narrowerActions} tone="bg-paper md:pl-[22px]" />}
    </div>
  )
}
