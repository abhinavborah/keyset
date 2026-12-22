"use client"
import { ChevronLeft, Search } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

const figureTones = { risk: "text-bad", ok: "text-ok", ink: "text-foreground" } as const

/**
 * Title row of a page: serif title, quiet description, actions on the right.
 * lead marks the leading part in the risk colour, only for a problem that needs action.
 * back adds a quiet link above the title, for pages that open from a list: back={{ label: "Keys", href: "/keys" }}.
 * figure is the main number of the page, set large beside the title: figure={19} title="of 32 keys have no owner".
 * figureOf adds the whole after a slash, smaller and grey: 19/32, so the share reads at a glance (the title then starts after the whole).
 * Its colour is ink on every page (Keys, Claims): the red stays on the "No owner" cells, not on the headline. risk and ok exist but no page uses them. The h1 still reads as one sentence.
 * Give no figure when the number is 0 and say in the title that all is well.
 * below goes under the title in place of the description.
 */
export function PageHeader({ title, lead, figure, figureOf, figureTone = "ink", description, below, actions, back, className }: { title: string; lead?: string; figure?: number | string; figureOf?: number | string; figureTone?: keyof typeof figureTones; description?: string; below?: React.ReactNode; actions?: React.ReactNode; back?: { label: string; href: string }; className?: string }) {
  const text = (
    <div className="min-w-0 [overflow-wrap:anywhere]">
      {back && (
        <Link href={back.href} className="motion-state type-meta -ml-2 mb-1 inline-flex min-h-11 items-center gap-0.5 rounded-control px-2 text-muted-foreground hover:text-primary md:min-h-8">
          <ChevronLeft aria-hidden size={15} strokeWidth={1.75} />{back.label}
        </Link>
      )}
      <h1 className="type-title" aria-label={figure === undefined ? undefined : `${figure}${figureOf === undefined ? "" : ` of ${figureOf}`} ${title}`}>{lead && <em className="text-risk not-italic">{lead} </em>}{title}</h1>
      {below ?? (description && <p className="type-read mt-2 max-w-[62ch] text-muted-foreground">{description}</p>)}
    </div>
  )
  return (
    <header className={cn("mb-7 flex flex-wrap items-start justify-between gap-x-6 gap-y-3", className)}>
      {figure === undefined ? text : (
        <div className="flex min-w-0 items-start gap-x-4 sm:gap-x-6">
          {/* A raw size on purpose: the figure is the one big number of the page, 56 to 80 px. */}
          <span aria-hidden className={cn("type-title shrink-0 leading-[0.95] tabular-nums", figureTones[figureTone])} style={{ fontSize: "clamp(56px, 4.4vw, 80px)", fontFeatureSettings: '"lnum" 1, "tnum" 1' }}>{figure}{figureOf !== undefined && <span className="text-[0.5em] text-muted-foreground">/{figureOf}</span>}</span>
          {text}
        </div>
      )}
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  )
}

/** A section label: Switzer 530, not serif. Leaves space above and a little below. */
export function SectionHeading({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn("type-label mt-9 mb-3 text-[15px]", className)}>{children}</h2>
}

/** The scrolling body of a page inside the panel, with the page padding. */
export function PageBody({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("enter min-h-0 flex-1 overflow-y-auto px-5 pt-6 pb-6 md:px-[34px] md:pt-[26px]", className)}><div className="mx-auto max-w-[1440px]">{children}</div></div>
}

/**
 * Chat and Approvals: a list pane and a detail pane, each scrolling by itself, filling the panel.
 * On phones one shows at a time: the list, or the detail with a Back button when showDetail is true.
 */
export function SplitPage({ list, detail, showDetail, onBack, listWidth = 348, className }: { list: React.ReactNode; detail: React.ReactNode; showDetail: boolean; onBack: () => void; listWidth?: number; className?: string }) {
  return (
    <div className={cn("grid min-h-0 flex-1 md:grid-cols-[var(--list-w)_minmax(0,1fr)]", className)} style={{ "--list-w": `${listWidth}px` } as React.CSSProperties}>
      <div className={cn("flex min-h-0 min-w-0 flex-col border-r", showDetail && "max-md:hidden")}>{list}</div>
      <div className={cn("flex min-h-0 min-w-0 flex-col", !showDetail && "max-md:hidden")}>
        <div className="border-b px-2 py-1 md:hidden">
          <Button variant="ghost" onClick={onBack}><ChevronLeft aria-hidden />Back</Button>
        </div>
        {detail}
      </div>
    </div>
  )
}

/** A search box with a magnifier. Pass shortcut (for example "⌘K") to show a key hint. */
export function SearchInput({ value, onChange, placeholder = "Search", shortcut, className }: { value: string; onChange: (v: string) => void; placeholder?: string; shortcut?: string; className?: string }) {
  return (
    <InputGroup className={cn("max-md:h-[46px]", className)}>
      <InputGroupAddon><Search aria-hidden /></InputGroupAddon>
      <InputGroupInput className="max-md:h-full" type="search" aria-label={placeholder} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      {shortcut && <InputGroupAddon align="inline-end"><kbd className="type-meta rounded-chip border bg-paper px-1.5">{shortcut}</kbd></InputGroupAddon>}
    </InputGroup>
  )
}

/** Tabs with a count after the label. A count of 0 or undefined is left out. */
export function CountTabs({ value, onChange, items, className }: { value: string; onChange: (v: string) => void; items: { value: string; label: string; count?: number }[]; className?: string }) {
  return (
    <Tabs value={value} onValueChange={onChange} className={className}>
      <TabsList className="w-full max-md:group-data-horizontal/tabs:h-[51px]">
        {items.map((it) => (
          <TabsTrigger key={it.value} value={it.value}>
            {it.label}{!!it.count && <span className="type-id ml-0.5">{it.count}</span>}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

/** Small crops of the paintings in public/paintings, one per empty state. [file, object-position, zoom] */
const arts = {
  key: ["perugino_keys_sm", "50% 55%", 2.2],
  mailbox: ["lorrain_seaport_sm", "30% 60%", 1.8],
  stamp: ["friedrich_wanderer_sm", "50% 35%", 1.6],
  hourglass: ["turner_temeraire_sm", "35% 60%", 2],
  handover: ["perugino_keys_sm", "47% 75%", 2.4],
  vault: ["perugino_keys_sm", "20% 40%", 2],
  padlock: ["friedrich_wanderer_sm", "50% 80%", 1.8],
} as const satisfies Record<string, readonly [string, string, number]>

/**
 * A calm empty state: a 104px picture, a serif title, one sentence and at most one action.
 * Say what is true and where the item will show up. Without art it shows no picture.
 */
export function EmptyState({ art, title, description, action, className, level = "h2" }: { art?: keyof typeof arts; title: string; description?: string; action?: React.ReactNode; className?: string; level?: "h1" | "h2" }) {
  const Heading = level
  return (
    <div className={cn("flex flex-col items-center gap-1.5 px-6 py-10 text-center", className)}>
      {art && (
        <span aria-hidden className="mb-2 block size-[104px] overflow-hidden rounded-card border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/paintings/${arts[art][0]}.webp`} alt="" width={104} height={104} className="size-full object-cover opacity-80 grayscale-[0.55]" style={{ objectPosition: arts[art][1], transform: `scale(${arts[art][2]})` }} />
        </span>
      )}
      <Heading className="type-section">{title}</Heading>
      {description && <p className="max-w-[34ch] text-muted-foreground text-balance">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
