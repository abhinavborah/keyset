"use client"
import { useRef, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ChevronDown, MoreHorizontal, Power, UserPlus, X } from "lucide-react"
import { GapSummary } from "./gap-summary"
import { allowed, gapCount, QUICK, tierRank, type QuickId } from "./model"
import { SetOwnerDialog } from "./set-owner-dialog"
import { TurnOffDialog } from "./turn-off-dialog"
import { StatusBadge, TierBadge } from "@/components/domain/badges"
import { KeyIdentity } from "@/components/domain/key-identity"
import { CountTabs, EmptyState, PageBody, PageHeader, SearchInput } from "@/components/domain/page"
import { PersonName } from "@/components/domain/people"
import { SortHead, SortMenu, SortStatus, useSortParams, type SortCol } from "@/components/domain/sort-head"
import { Pager, PHONE_SIZE, isWide, rowsFit, useFit, usePager } from "@/components/domain/pager"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { score } from "@/lib/search"
import { sortRows, type Cell } from "@/lib/sort"
import { parseIso } from "@/lib/core/time.ts"
import { ago, people, tools, useStore } from "@/lib/store"
import type { KeyRecord } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Ascending for dates: oldest first for "Last used", soonest first for "Expires". Empty values go last. */
const COLS: SortCol[] = [
  { id: "name", label: "Key", asc: "A to Z", desc: "Z to A" },
  { id: "owner", label: "Owner", asc: "A to Z, no owner last", desc: "Z to A, no owner first" },
  { id: "tier", label: "Risk", asc: "lowest first", desc: "highest first" },
  { id: "used", label: "Last used", asc: "oldest first", desc: "newest first" },
  { id: "expires", label: "Expires", asc: "soonest first", desc: "latest first" },
]
/** Fixed column shares, so a sort or a page never moves a header. Each is the longest content of any page, as a share of the table minimum. They add up to less than 100, because the Actions column is a fixed 3rem. */
const SHARE: Record<string, string> = {
  name: "w-[30%] xl:w-[32%]",
  owner: "w-[22%] xl:w-[23.2%]",
  tier: "w-[11%] xl:w-[11.1%]",
  used: "w-[14.5%] xl:w-[14.4%]",
  expires: "w-[14.5%] xl:w-[13.3%]",
}
const time = (iso: string): Cell => (iso ? parseIso(iso).getTime() : null)

/** Fixed heights, so the page size can come from the free height: the header row and one table row. */
const HEAD_H = 44
const ROW_H = 56

const sortValue = (k: KeyRecord, c: string): Cell => {
  switch (c) {
    case "name": return k.name
    case "owner": return k.owner
    case "tier": return tierRank(k)
    case "used": return time(k.lastUsedAt)
    case "expires": return time(k.expiresAt)
  }
}

const RISKS = [
  { value: "1", label: "Tier 1, low risk" },
  { value: "2", label: "Tier 2, medium risk" },
  { value: "3", label: "Tier 3, high risk" },
  { value: "E", label: "Emergency" },
]

/** One date style for the list: words in muted body text, the exact day in the title. */
function DateCell({ iso, empty }: { iso: string; empty: string }) {
  const { state } = useStore()
  return <span className="text-muted-foreground" title={iso ? iso.slice(0, 10) : undefined}>{iso ? ago(state, iso) : empty}</span>
}

/** A filter as a menu. The first item clears it. */
function FilterMenu({ label, all, value, onChange, options }: { label: string; all: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  const shown = options.find((o) => o.value === value)?.label
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" aria-label={`${label}: ${shown ?? all}`} className={cn(value && "border-primary bg-selected")}>
          {shown ?? label}<ChevronDown aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup value={value || "all"} onValueChange={(v) => onChange(v === "all" ? "" : v)}>
          <DropdownMenuRadioItem value="all">{all}</DropdownMenuRadioItem>
          {options.map((o) => <DropdownMenuRadioItem key={o.value} value={o.value}>{o.label}</DropdownMenuRadioItem>)}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The row menu: open, set owner, turn off. Only actions the core accepts are offered. */
function RowMenu({ k, onOwner, onOff }: { k: KeyRecord; onOwner: () => void; onOff: () => void }) {
  const { state } = useStore()
  const router = useRouter()
  const canOwn = people.some((p) => allowed(state, { type: "set_owner", keyId: k.id, owner: p.name }))
  const canOff = allowed(state, { type: "turn_off_key", keyId: k.id })
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="max-md:min-w-11" aria-label={`Actions for ${k.name}`} onClick={(e) => e.stopPropagation()}><MoreHorizontal aria-hidden /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem onSelect={() => router.push(`/keys/record?id=${k.id}`)}>Open key</DropdownMenuItem>
        {canOwn && <DropdownMenuItem onSelect={onOwner}><UserPlus aria-hidden />{k.owner ? "Change owner" : "Set owner"}</DropdownMenuItem>}
        {canOff && <DropdownMenuItem variant="destructive" onSelect={onOff}><Power aria-hidden />{!k.owner && k.status === "active" ? "Pause key" : "Turn off key"}</DropdownMenuItem>}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function KeysView() {
  const { state } = useStore()
  const router = useRouter()
  const path = usePathname()
  const sp = useSearchParams()
  const [ownerFor, setOwnerFor] = useState<string | null>(null)
  const [offFor, setOffFor] = useState<string | null>(null)
  const q = sp.get("q") ?? ""
  const tool = sp.get("tool") ?? ""
  const tier = sp.get("tier") ?? ""
  const quick = (sp.get("f") ?? "").split(",").find((f): f is QuickId => QUICK.some((x) => x.id === f)) ?? ""
  const [sort, sortBy] = useSortParams(COLS, ["page"])

  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(sp.toString())
    for (const [k, v] of Object.entries(patch)) if (v) next.set(k, v)
      else next.delete(k)
    if (!("page" in patch)) next.delete("page")
    const s = next.toString()
    router.replace(s ? `${path}?${s}` : path, { scroll: false })
  }

  const { live, gaps } = gapCount(state.keys)
  const counts = Object.fromEntries(QUICK.map((f) => [f.id, state.keys.filter((k) => f.test(state, k)).length])) as Record<QuickId, number>

  const rows = (() => {
    const test = QUICK.find((f) => f.id === quick)?.test
    const list = state.keys.filter(
      (k) =>
        score(`${k.name} ${k.id} ${k.tool} ${k.owner} ${k.createdBy} ${k.purpose}`, q) > 0 &&
        (!tool || k.tool === tool) &&
        (!tier || (tier === "E" ? tierRank(k) === 4 : k.tier === tier)) &&
        (!test || test(state, k)),
    )
    // Not set is the order by id.
    return sortRows([...list].sort((a, b) => a.id.localeCompare(b.id)), sort, sortValue, ["owner"])
  })()

  const listRef = useRef<HTMLDivElement>(null)
  const fit = useFit(listRef, "below", (room) => (isWide() ? rowsFit(room, HEAD_H + 2, ROW_H, 5, 15) : PHONE_SIZE), rows.length > 0)
  const pg = usePager({ total: rows.length, size: fit })
  const shown = rows.slice(pg.start, pg.end)

  const filtered = !!(q || tool || tier || quick)
  const clear = () => router.replace(path, { scroll: false })
  const ownerKey = state.keys.find((k) => k.id === ownerFor)
  const offKey = state.keys.find((k) => k.id === offFor)

  return (
    <PageBody>
      <div data-tour="keys-head">
        {gaps === 0 ? (
          <PageHeader title={`All ${live.length} live keys have an owner and a purpose on record`} description="Every key can be reviewed, renewed or switched off by someone who knows it." className="mb-5 pt-3" />
        ) : (
          <PageHeader
            figure={gaps}
            figureOf={live.length}
            title="keys have no owner or no purpose on record"
            below={<GapSummary keys={live} />}
            className="mb-5 pt-3 xl:[&_h1]:max-w-none"
          />
        )}
      </div>
      <div data-tour="keys-filters" className="mb-3 flex flex-wrap items-center gap-2">
        <SearchInput className="max-w-sm min-w-48 flex-1" value={q} onChange={(v) => set({ q: v })} placeholder="Search keys" />
        <FilterMenu label="Tool" all="All tools" value={tool} onChange={(v) => set({ tool: v })} options={tools.map((t) => ({ value: t, label: t }))} />
        <FilterMenu label="Risk" all="All risk levels" value={tier} onChange={(v) => set({ tier: v })} options={RISKS} />
        <div className="md:hidden"><SortMenu cols={COLS} sort={sort} onSort={sortBy} /></div>
        {filtered && <Button variant="ghost" onClick={clear}><X aria-hidden />Clear</Button>}
      </div>
      <div data-tour="keys-tabs" className="mb-4 max-w-full overflow-x-auto overflow-y-hidden [scrollbar-width:none] max-xl:[mask-image:linear-gradient(to_right,#000_calc(100%-24px),transparent)]">
        <CountTabs
          className="w-max"
          value={quick || "all"}
          onChange={(v) => set({ f: v === "all" ? "" : v })}
          items={[{ value: "all", label: "All", count: state.keys.length }, ...QUICK.map((f) => ({ value: f.id, label: f.label, count: counts[f.id] }))]}
        />
      </div>
      <p className="type-id sr-only" role="status">{rows.length} of {state.keys.length} keys shown</p>
      <SortStatus cols={COLS} sort={sort} />

      {rows.length === 0 ? (
        <EmptyState
          art="key"
          title="No key matches"
          description="Nothing fits this search and these filters together."
          action={<Button variant="outline" onClick={clear}>Clear filters</Button>}
        />
      ) : (
        <div ref={listRef} data-tour="keys-list" className="scroll-mt-4">
          <div className="hidden rounded-xl border bg-card shadow-card md:block" style={pg.pages > 1 ? { minHeight: HEAD_H + 2 + pg.size * ROW_H } : undefined}>
            <table className="w-full min-w-[670px] table-fixed border-separate xl:min-w-[810px] border-spacing-0 text-left">
              <thead>
                <tr>
                  {COLS.map((c) => (
                    <SortHead
                      key={c.id}
                      col={c}
                      sort={sort}
                      onSort={sortBy}
                      className={cn("sticky top-0 z-10 border-b px-3 xl:px-4", SHARE[c.id])}
                    />
                  ))}
                  <th scope="col" className="sticky top-0 z-10 h-11 w-12 rounded-tr-xl border-b bg-paper"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((k) => (
                  <tr key={k.id} onClick={() => router.push(`/keys/record?id=${k.id}`)} className="motion-state group h-14 cursor-pointer hover:bg-muted">
                    <td className="max-w-[22rem] border-b px-3 py-2 xl:px-4 group-last:border-b-0">
                      <div className="flex items-center gap-2">
                        <KeyIdentity keyRecord={k} href={`/keys/record?id=${k.id}`} />
                        {k.status !== "active" && <StatusBadge status={k.status} />}
                      </div>
                    </td>
                    <td className="max-w-[12rem] border-b px-3 py-2 xl:px-4 group-last:border-b-0"><PersonName name={k.owner} avatar empty="No owner" emptyAlert /></td>
                    <td className="border-b px-3 py-2 xl:px-4 group-last:border-b-0"><TierBadge tier={k.tier} /></td>
                    <td className="border-b px-3 py-2 xl:px-4 whitespace-nowrap group-last:border-b-0"><DateCell iso={k.lastUsedAt} empty="Not used yet" /></td>
                    <td className="border-b px-3 py-2 xl:px-4 whitespace-nowrap group-last:border-b-0"><DateCell iso={k.status === "expired" ? "" : k.expiresAt} empty={k.status === "expired" ? "Expired" : "No end date"} /></td>
                    <td className="border-b px-2 py-2 text-right group-last:border-b-0"><RowMenu k={k} onOwner={() => setOwnerFor(k.id)} onOff={() => setOffFor(k.id)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="divide-y rounded-xl border bg-card shadow-card md:hidden" aria-label="Keys">
            {shown.map((k) => (
              <li key={k.id} className="flex items-start gap-1 py-1 pr-1 pl-3.5">
                <Link href={`/keys/record?id=${k.id}`} className="min-w-0 flex-1 space-y-1.5 py-2.5 focus-visible:outline-2 focus-visible:outline-ring">
                  <KeyIdentity keyRecord={k} />
                  <span className="type-meta flex flex-wrap items-center gap-x-2.5 gap-y-1 text-muted-foreground">
                    <TierBadge tier={k.tier} />
                    {k.status !== "active" && <StatusBadge status={k.status} />}
                    <PersonName name={k.owner} avatar size={16} empty="No owner" emptyAlert />
                    <span>{k.lastUsedAt ? <>Used <DateCell iso={k.lastUsedAt} empty="" /></> : "Not used yet"}</span>
                    <span>{k.status === "expired" ? "Expired" : k.expiresAt ? <>Ends <DateCell iso={k.expiresAt} empty="" /></> : "No end date"}</span>
                  </span>
                </Link>
                <RowMenu k={k} onOwner={() => setOwnerFor(k.id)} onOff={() => setOffFor(k.id)} />
              </li>
            ))}
          </ul>
          <Pager {...pg} total={rows.length} onPage={pg.go} noun="Keys" topRef={listRef} className="mt-3" />
        </div>
      )}
      {ownerKey && <SetOwnerDialog keyRecord={ownerKey} open onOpenChange={(o) => !o && setOwnerFor(null)} />}
      {offKey && <TurnOffDialog keyRecord={offKey} open onOpenChange={(o) => !o && setOffFor(null)} />}
    </PageBody>
  )
}
