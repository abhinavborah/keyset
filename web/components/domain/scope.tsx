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
      <p className="font-mono text-xs break-words text-muted-foreground">{scopes}</p>
    </div>
  )
}

function GrantColumn({ title, grant, tone }: { title: string; grant: Grant; tone?: string }) {
  return (
    <section aria-label={title} className={cn("min-w-0 space-y-3 rounded-lg border p-3", tone)}>
      <h4 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h4>
      <div>
        <p className="mb-1.5 text-xs font-medium text-muted-foreground">It can</p>
        <CanList items={grant.can} />
      </div>
      {grant.cannot && (
        <div>
          <p className="mb-1.5 text-xs font-medium text-muted-foreground">It cannot</p>
          <p>{grant.cannot}</p>
        </div>
      )}
      <dl className="grid grid-cols-[4.5rem_1fr] gap-x-2 gap-y-1 text-xs">
        <dt className="text-muted-foreground">Target</dt>
        <dd>{grant.target}</dd>
        <dt className="text-muted-foreground">Time</dt>
        <dd>{grant.duration}</dd>
        <dt className="text-muted-foreground">Scopes</dt>
        <dd className="font-mono break-words">{grant.scopes}</dd>
      </dl>
    </section>
  )
}

/** What was asked next to the narrower grant. With no narrower grant, shows the ask alone. */
export function GrantCompare({ asked, narrower }: { asked: Grant; narrower: Grant | null }) {
  return (
    <div className={cn("grid gap-3", narrower && "md:grid-cols-2")}>
      <GrantColumn title="Asked for" grant={asked} />
      {narrower && <GrantColumn title="Narrower, suggested" grant={narrower} tone="border-primary/40 bg-sidebar-accent/40" />}
    </div>
  )
}
