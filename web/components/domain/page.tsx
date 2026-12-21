/**
 * Title row of a page. The title is a statement of the work, for example "have no owner or no purpose on record".
 * lead marks the leading part in the risk colour, only when it is a problem that needs action: lead="19 of 32 keys".
 */
export function PageHeader({ title, lead, description, actions }: { title: string; lead?: string; description?: string; actions?: React.ReactNode }) {
  return (
    <header className="mb-7 mt-2 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="type-title">{lead && <em className="text-risk not-italic">{lead} </em>}{title}</h1>
        {description && <p className="type-read mt-2 max-w-[62ch] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  )
}

/** One muted line in the ledger layout. The action is a text link when there is a next step. */
export function EmptyState({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="grid gap-x-4 border-y py-2.5 md:grid-cols-[var(--gutter)_minmax(0,1fr)]">
      <span className="type-id text-muted-foreground">none</span>
      <p className="text-muted-foreground">
        {title}.{description && <> {description}</>}
        {action && <> <span className="type-label text-foreground">{action}</span></>}
      </p>
    </div>
  )
}
