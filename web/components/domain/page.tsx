import Link from "next/link"

import { cn } from "@/lib/utils"

/**
 * Title row of a page. The title is a statement of the work, for example "have no owner or no purpose on record".
 * lead marks the leading part in the risk colour, only when it is a problem that needs action: lead="19 of 32 keys".
 * back adds a quiet link above the title, for pages that open from a list: back={{ label: "Keys", href: "/keys" }}.
 */
export function PageHeader({ title, lead, description, actions, back }: { title: string; lead?: string; description?: string; actions?: React.ReactNode; back?: { label: string; href: string } }) {
  return (
    <header className="mb-7 mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="motion-state type-meta -ml-2 mb-1 inline-flex min-h-11 items-center rounded-control px-2 text-muted-foreground hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring md:min-h-8">
            <span aria-hidden>&lsaquo;&nbsp;</span>{back.label}
          </Link>
        )}
        <h1 className="type-title">{lead && <em className="text-risk not-italic">{lead} </em>}{title}</h1>
        {description && <p className="type-read mt-2 max-w-[62ch] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 md:[&>[data-variant=ghost]:last-child]:-mr-2.5">{actions}</div>}
    </header>
  )
}

/**
 * A section heading. It leaves 40px above and 8px below, so it reads as the start of what follows and
 * never as the end of the list before it. A wrapper that owns the space above (such as the Home section) passes className="mt-0".
 */
export function SectionHeading({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn("type-section mt-10 mb-2", className)}>{children}</h2>
}

/**
 * One calm line in the ledger layout, with the gutter left empty. Say what is true, then give one next step as
 * action (a text link or button). Without an action, the description should say where the item will appear.
 */
export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="grid gap-x-4 border-y py-2.5 md:grid-cols-[var(--gutter)_minmax(0,1fr)]">
      <span aria-hidden className="hidden md:block" />
      <p className="text-muted-foreground">
        {title}.{description && <> {description}</>}
        {action && <> <span className="type-label text-foreground">{action}</span></>}
      </p>
    </div>
  )
}
