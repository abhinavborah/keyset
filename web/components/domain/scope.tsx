import { RiskMark } from "./badges"
import { scopeText } from "@/lib/store"
import type { Grant } from "@/lib/types"
import { cn } from "@/lib/utils"

function CanList({ items }: { items: { text: string; risk?: string }[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((c) => (
        <li key={c.text} className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{c.text}</span>
          {c.risk && <RiskMark risk={c.risk} />}
        </li>
      ))}
    </ul>
  )
}

/** What a scope string lets a key do, in plain words, with risk marked. */
export function ScopeList({ scopes }: { scopes: string }) {
  return (
    <div className="space-y-1.5">
      <CanList items={scopeText(scopes)} />
      <p className="type-id break-words text-muted-foreground">{scopes}</p>
    </div>
  )
}

function GrantColumn({ title, grant, tone }: { title: string; grant: Grant; tone?: string }) {
  return (
    <section aria-label={title} className={cn("min-w-0 space-y-3 p-4", tone)}>
      <h4 className="type-section">{title}</h4>
      <CanList items={grant.can} />
      {grant.cannot && <p className="text-muted-foreground">{grant.cannot}</p>}
      <dl className="grid grid-cols-[4.5rem_1fr] gap-x-2 gap-y-1">
        <dt className="type-id text-muted-foreground">Target</dt>
        <dd>{grant.target}</dd>
        <dt className="type-id text-muted-foreground">Time</dt>
        <dd>{grant.duration}</dd>
        <dt className="type-id text-muted-foreground">Scopes</dt>
        <dd className="type-id break-words">{grant.scopes}</dd>
      </dl>
    </section>
  )
}

/** What was asked next to the narrower grant, split by one hairline. With no narrower grant, shows the ask alone. */
export function GrantCompare({ asked, narrower }: { asked: Grant; narrower: Grant | null }) {
  return (
    <div className={cn("grid overflow-hidden rounded-panel border", narrower && "md:grid-cols-2")}>
      <GrantColumn title="Asked for" grant={asked} />
      {narrower && <GrantColumn title="Narrower, suggested" grant={narrower} tone="border-t bg-sidebar md:border-t-0 md:border-l" />}
    </div>
  )
}
