import Link from "next/link"

import { cn } from "@/lib/utils"

/** The list wrapper: a 1px ink rule on top, hairlines between rows and at the bottom. */
export function LedgerList({ children, className }: { children: React.ReactNode; className?: string }) {
  return <ul className={cn("divide-y border-y border-t-foreground", className)}>{children}</ul>
}

/**
 * One row of any list, record, history or message. The gutter (84px, mono) holds the id or the time,
 * so it lines up down the page and across screens. On phones the gutter sits above the row.
 * Pass href to make the whole row a link.
 */
export function LedgerRow({ gutter, children, trailing, href, className }: { gutter: React.ReactNode; children: React.ReactNode; trailing?: React.ReactNode; href?: string; className?: string }) {
  const inner = (
    <div className={cn("grid min-h-[38px] gap-x-4 gap-y-0.5 py-2.5 md:items-baseline", trailing ? "md:grid-cols-[var(--gutter)_minmax(0,1fr)_auto]" : "md:grid-cols-[var(--gutter)_minmax(0,1fr)]", className)}>
      <div className="type-id min-w-0 text-muted-foreground">{gutter}</div>
      <div className="min-w-0 [overflow-wrap:anywhere]">{children}</div>
      {trailing && <div className="min-w-0 md:text-right md:[&>[data-variant=ghost]:last-child]:-mr-2.5">{trailing}</div>}
    </div>
  )
  return (
    <li>
      {href ? (
        <Link href={href} className="motion-state -mx-3 block px-3 hover:bg-muted">
          {inner}
        </Link>
      ) : (
        inner
      )}
    </li>
  )
}
