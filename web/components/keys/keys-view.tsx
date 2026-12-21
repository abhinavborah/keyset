"use client"
import { useRef, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { ArrowDown, ArrowUp, ChevronDown, MoreHorizontal, Power, UserPlus, X } from "lucide-react"
import { allowed, QUICK, tierRank, unusedDays, type QuickId } from "./model"
import { SetOwnerDialog } from "./set-owner-dialog"
import { TurnOffDialog } from "./turn-off-dialog"
import { StatusBadge, TierBadge } from "@/components/domain/badges"
import { KeyIdentity } from "@/components/domain/key-identity"
import { CountTabs, EmptyState, PageBody, PageHeader, SearchInput } from "@/components/domain/page"
import { PersonName } from "@/components/domain/people"
import { Pager, PHONE_SIZE, isWide, rowsFit, useFit, usePager } from "@/components/domain/pager"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { score } from "@/lib/search"
import { ago, people, tools, useStore } from "@/lib/store"
import type { AppState, KeyRecord } from "@/lib/types"
import { cn } from "@/lib/utils"

const COLS = [
  { id: "name", label: "Key" },
  { id: "owner", label: "Owner" },
  { id: "tier", label: "Risk" },
  { id: "used", label: "Last used" },
  { id: "expires", label: "Expires" },
] as const
type Col = (typeof COLS)[number]["id"]
type Sort = Col | "id"

/** Fixed heights, so the page size can come from the free height: the header row and one table row. */
const HEAD_H = 44
const ROW_H = 56

const sortValue = (s: AppState, k: KeyRecord, c: Sort): string | number => {
  switch (c) {
    case "id": return k.id
    case "name": return k.name.toLowerCase()
    case "owner": return k.owner ? k.owner.toLowerCase() : "\uffff"
    case "tier": return tierRank(k)
    case "used": return Number.isFinite(unusedDays(s, k)) ? unusedDays(s, k) : 1e9
    case "expires": return k.expiresAt || "\uffff"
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
        <Button variant="ghost" size="icon" aria-label={`Actions for ${k.name}`} onClick={(e) => e.stopPropagation()}><MoreHorizontal aria-hidden /></Button>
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
  const sort = (COLS.find((c) => c.id === sp.get("sort"))?.id ?? "id") as Sort
  const desc = sp.get("dir") === "desc"

  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(sp.toString())
    for (const [k, v] of Object.entries(patch)) if (v) next.set(k, v)
      else next.delete(k)
    if (!("page" in patch)) next.delete("page")
    const s = next.toString()
    router.replace(s ? `${path}?${s}` : path, { scroll: false })
  }

  const noOwner = state.keys.filter((k) => !k.owner).length
  const noPurpose = state.keys.filter((k) => !k.purpose.trim()).length
  const both = state.keys.filter((k) => !k.owner && !k.purpose.trim()).length
  const gaps = noOwner + noPurpose - both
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
    const dir = desc ? -1 : 1
    return [...list].sort((a, b) => {
      const x = sortValue(state, a, sort)
      const y = sortValue(state, b, sort)
      return (x < y ? -1 : x > y ? 1 : a.id.localeCompare(b.id)) * dir
    })
  })()

  const listRef = useRef<HTMLDivElement>(null)
  const fit = useFit(listRef, "below", (room) => (isWide() ? rowsFit(room, HEAD_H + 2, ROW_H, 5, 15) : PHONE_SIZE), rows.length > 0)
  const pg = usePager({ total: rows.length, size: fit })
  const shown = rows.slice(pg.start, pg.end)

  const filtered = !!(q || tool || tier || quick)
  const clear = () => router.replace(path, { scroll: false })
  const sortBy = (id: Col) => set(sort === id ? { dir: desc ? "" : "desc" } : { sort: id, dir: "" })
  const ownerKey = state.keys.find((k) => k.id === ownerFor)
  const offKey = state.keys.find((k) => k.id === offFor)

  return (
    <PageBody>
      {gaps === 0 ? (
        <PageHeader title={`All ${state.keys.length} keys have an owner and a purpose on record`} description="Every key can be reviewed, renewed or switched off by someone who knows it." className="mb-5" />
      ) : (
        <PageHeader
          figure={gaps}
          figureTone="risk"
          title={`of ${state.keys.length} keys have no owner or no purpose on record`}
          below={
            <div className="mt-2.5 max-w-[34rem]">
              <div role="img" aria-label={`${gaps} of ${state.keys.length} keys`} className="h-1.5 overflow-hidden rounded-full bg-border">
                <i className="block h-full rounded-full bg-bad" style={{ width: `${(gaps / state.keys.length) * 100}%` }} />
              </div>
              <ul className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 sm:gap-x-6">
                {([[noOwner, "no owner"], [noPurpose, "no purpose"], [both, "lack both"]] as const).map(([n, label]) => (
                  <li key={label} className="flex items-baseline gap-1.5"><span className="type-section">{n}</span><span className="type-meta text-muted-foreground">{label}</span></li>
                ))}
              </ul>
            </div>
          }
          className="mb-5 xl:[&_h1]:max-w-none"
        />
      )}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchInput className="max-w-sm min-w-48 flex-1" value={q} onChange={(v) => set({ q: v })} placeholder="Search name, id, owner or purpose" />
        <FilterMenu label="Tool" all="All tools" value={tool} onChange={(v) => set({ tool: v })} options={tools.map((t) => ({ value: t, label: t }))} />
        <FilterMenu label="Risk" all="All risk levels" value={tier} onChange={(v) => set({ tier: v })} options={RISKS} />
        {filtered && <Button variant="ghost" onClick={clear}><X aria-hidden />Clear</Button>}
      </div>
      <div className="mb-4 max-w-full overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
        <CountTabs
          className="w-max"
          value={quick || "all"}
          onChange={(v) => set({ f: v === "all" ? "" : v })}
          items={[{ value: "all", label: "All", count: state.keys.length }, ...QUICK.map((f) => ({ value: f.id, label: f.label, count: counts[f.id] }))]}
        />
      </div>
      <p className="type-id sr-only" role="status">{rows.length} of {state.keys.length} keys shown</p>

      {rows.length === 0 ? (
        <EmptyState
          art="key"
          title="No key matches"
          description="Nothing fits this search and these filters together."
          action={<Button variant="outline" onClick={clear}>Clear filters</Button>}
        />
      ) : (
        <div ref={listRef} className="scroll-mt-4">
          <div className="hidden rounded-xl border bg-card shadow-card md:block" style={pg.pages > 1 ? { minHeight: HEAD_H + 2 + pg.size * ROW_H } : undefined}>
            <table className="w-full border-separate border-spacing-0 text-left">
              <thead>
                <tr>
                  {COLS.map((c, i) => (
                    <th
                      key={c.id}
                      scope="col"
                      aria-sort={sort === c.id ? (desc ? "descending" : "ascending") : "none"}
                      className={cn("type-meta sticky top-0 z-10 h-11 border-b bg-paper px-3 xl:px-4 font-normal text-muted-foreground", i === 0 && "rounded-tl-xl", c.id === "expires" && "hidden xl:table-cell")}
                    >
                      <button type="button" className={cn("motion-state inline-flex items-center gap-1 rounded-chip hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring", sort === c.id && "text-foreground")} onClick={() => sortBy(c.id)}>
                        {c.label}
                        {sort === c.id && (desc ? <ArrowDown aria-hidden size={13} /> : <ArrowUp aria-hidden size={13} />)}
                      </button>
                    </th>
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
                    <td className="hidden border-b px-3 py-2 xl:px-4 whitespace-nowrap group-last:border-b-0 xl:table-cell"><DateCell iso={k.status === "expired" ? "" : k.expiresAt} empty={k.status === "expired" ? "Expired" : "No end date"} /></td>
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
