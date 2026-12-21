import Link from "next/link"

import { ToolLogo } from "./tool-logo"
import { cn } from "@/lib/utils"
import type { KeyRecord } from "@/lib/types"

/** A key as logo, name and "Tool, id". With href the name links to the record. */
export function KeyIdentity({ keyRecord: k, href, size = 32, className }: { keyRecord: Pick<KeyRecord, "id" | "tool" | "name">; href?: string; size?: number; className?: string }) {
  const name = <span className="type-label block truncate">{k.name}</span>
  return (
    <span className={cn("flex min-w-0 items-center gap-3", className)}>
      <ToolLogo tool={k.tool} size={size} />
      <span className="min-w-0">
        {href ? <Link href={href} className="motion-state rounded-chip hover:text-primary">{name}</Link> : name}
        <span className="type-meta block truncate text-muted-foreground">{k.tool}, {k.id}</span>
      </span>
    </span>
  )
}

/** One fact with a small icon: a lucide icon element, then the words. */
export function FactRow({ icon, children, className }: { icon: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("type-meta inline-flex items-center gap-1.5 text-muted-foreground [&_svg]:size-[15px] [&_svg]:shrink-0", className)}>
      <span aria-hidden className="inline-flex">{icon}</span>
      {children}
    </span>
  )
}
