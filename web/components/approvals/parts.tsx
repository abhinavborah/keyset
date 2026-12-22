"use client"
import { FileText } from "lucide-react"

import { TierBadge } from "@/components/domain/badges"
import { requestTitle } from "./title"
import { PersonAvatar } from "@/components/domain/person"
import { ToolLogo } from "@/components/domain/tool-logo"
import { When } from "@/components/domain/when"
import type { AccessRequest } from "@/lib/types"
import { cn } from "@/lib/utils"

export const first = (name: string) => name.split(" ")[0]

/** Scrolling body of the detail pane. The action bar is the next flex child, never fixed. */
export function Body({ children }: { children: React.ReactNode }) {
  return <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-6 pb-4 md:px-[44px] md:pt-4">{children}</div>
}

/** Row at the bottom of the detail pane: a note on the left, buttons on the right. */
export function ActionBar({ note, children }: { note?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div role="group" aria-label="Decision" data-tour="appr-decision" className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t bg-card px-5 py-3 pb-3 md:px-[44px]">
      <p className="type-meta min-w-0 flex-1 basis-60 text-muted-foreground max-md:line-clamp-2">{note}</p>
      <div className="flex items-center gap-2 max-md:w-full max-md:[&>*]:min-h-11 max-md:[&>*]:flex-1">{children}</div>
    </div>
  )
}

export function DetailHeader({ r }: { r: AccessRequest }) {
  return (
    <header className="flex items-start gap-x-4">
      <ToolLogo tool={r.tool} size={52} className="shrink-0 rounded-xl" />
      <div className="min-w-0 flex-1">
        <h2 className="type-section max-w-none leading-[1.05]">{requestTitle(r)}</h2>
        <p className="type-read mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground">
          <span className="inline-flex items-center gap-1.5"><PersonAvatar name={r.requester} size={20} />{r.requester}, {r.team}</span>
          <span aria-hidden className="max-md:hidden">·</span>
          <span className="whitespace-nowrap"><span className="type-id">{r.id}</span> <span aria-hidden>·</span> asked <When iso={r.submittedAt} /></span>
        </p>
      </div>
      <span className="shrink-0"><TierBadge tier={r.tier} /></span>
    </header>
  )
}

export function PurposeBox({ r }: { r: AccessRequest }) {
  return (
    <div className="flex gap-3.5 rounded-xl border bg-muted/40 px-5 py-2.5">
      <FileText aria-hidden size={17} strokeWidth={1.75} className="mt-0.5 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <p className="type-label break-words">{r.purpose}</p>
        <p className="type-read text-muted-foreground">For {r.asked.duration}. Fallback owner: {r.fallbackOwner || "none named"}.</p>
      </div>
    </div>
  )
}

export function Heading({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h3 className={cn("type-label text-[15px]", className)}>{children}</h3>
}
