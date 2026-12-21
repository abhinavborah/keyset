"use client"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { QUICK, tierRank, unusedDays, type QuickId } from "./model"
import { TierBadge } from "@/components/domain/badges"
import { LedgerList, LedgerRow } from "@/components/domain/ledger"
import { EmptyState, PageHeader } from "@/components/domain/page"
import { When } from "./when"
import { KeyRef, PersonName } from "@/components/domain/people"
import { StatusBadge } from "@/components/domain/badges"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { tools, useStore } from "@/lib/store"
import type { AppState, KeyRecord } from "@/lib/types"
import { cn } from "@/lib/utils"

const COLS = [
  { id: "id", label: "Key" },
  { id: "name", label: "Name" },
  { id: "tool", label: "Tool" },
  { id: "owner", label: "Owner" },
  { id: "tier", label: "Tier" },
  { id: "used", label: "Last used" },
  { id: "expires", label: "Expires" },
] as const
type Col = (typeof COLS)[number]["id"]

const sortValue = (s: AppState, k: KeyRecord, c: Col): string | number => {
  switch (c) {
    case "id": return k.id
    case "name": return k.name.toLowerCase()
    case "tool": return k.tool
    case "owner": return k.owner ? k.owner.toLowerCase() : "\uffff"
    case "tier": return tierRank(k)
    case "used": return Number.isFinite(unusedDays(s, k)) ? unusedDays(s, k) : 1e9
    case "expires": return k.expiresAt || "\uffff"
  }
}

const matches = (k: KeyRecord, q: string) =>
  [k.name, k.id, k.owner, k.createdBy, k.purpose].some((v) => v.toLowerCase().includes(q))

function ExpiresText({ k }: { k: KeyRecord }) {
  if (k.status === "expired") return <span className="text-muted-foreground">Expired</span>
  return k.expiresAt ? <When iso={k.expiresAt} /> : <span className="text-muted-foreground">No end date</span>
}

export function KeysView() {
  const { state } = useStore()
  const router = useRouter()
  const path = usePathname()
  const sp = useSearchParams()
  const q = sp.get("q") ?? ""
  const tool = sp.get("tool") ?? ""
  const tier = sp.get("tier") ?? ""
  const quick = (sp.get("f") ?? "").split(",").filter((f): f is QuickId => QUICK.some((x) => x.id === f))
  const sort = (COLS.find((c) => c.id === sp.get("sort"))?.id ?? "id") as Col
  const desc = sp.get("dir") === "desc"

  const set = (patch: Record<string, string>) => {
    const next = new URLSearchParams(sp.toString())
    for (const [k, v] of Object.entries(patch)) if (v) next.set(k, v)
      else next.delete(k)
    const s = next.toString()
    router.replace(s ? `${path}?${s}` : path, { scroll: false })
  }

  const gaps = state.keys.filter((k) => !k.owner || !k.purpose.trim()).length
  const counts = Object.fromEntries(QUICK.map((f) => [f.id, state.keys.filter((k) => f.test(state, k)).length])) as Record<QuickId, number>

  const rows = (() => {
    const needle = q.trim().toLowerCase()
    const list = state.keys.filter(
      (k) =>
        (!needle || matches(k, needle)) &&
        (!tool || k.tool === tool) &&
        (!tier || (tier === "E" ? tierRank(k) === 4 : k.tier === tier)) &&
        quick.every((id) => QUICK.find((f) => f.id === id)!.test(state, k)),
    )
    const dir = desc ? -1 : 1
    return [...list].sort((a, b) => {
      const x = sortValue(state, a, sort)
      const y = sortValue(state, b, sort)
      return (x < y ? -1 : x > y ? 1 : a.id.localeCompare(b.id)) * dir
    })
  })()

  const filtered = !!(q || tool || tier || quick.length)
  const toggle = (id: QuickId) => set({ f: (quick.includes(id) ? quick.filter((x) => x !== id) : [...quick, id]).join(",") })

  return (
    <>
      <PageHeader
        title={`Keys: ${gaps} of ${state.keys.length} keys have no owner or no purpose on record`}
        description="A key nobody owns cannot be reviewed, renewed or switched off safely. Open a key to set an owner or turn it off."
      />
      <div className="mb-3 grid gap-2 md:grid-cols-[minmax(0,1fr)_11rem_9rem]">
        <Input aria-label="Search keys by name, id, owner, creator or purpose" placeholder="Search name, id, owner, creator, purpose" value={q} onChange={(e) => set({ q: e.target.value })} />
        <Select value={tool || "all"} onValueChange={(v) => set({ tool: v === "all" ? "" : v })}>
          <SelectTrigger aria-label="Filter by tool" className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All tools</SelectItem>
            {tools.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={tier || "all"} onValueChange={(v) => set({ tier: v === "all" ? "" : v })}>
          <SelectTrigger aria-label="Filter by tier" className="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All tiers</SelectItem>
            <SelectItem value="1">Tier 1</SelectItem>
            <SelectItem value="2">Tier 2</SelectItem>
            <SelectItem value="3">Tier 3</SelectItem>
            <SelectItem value="E">Emergency</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Quick filters">
        {QUICK.map((f) => {
          const on = quick.includes(f.id)
          return (
            <Button key={f.id} variant="outline" aria-pressed={on} onClick={() => toggle(f.id)} className={cn("motion-state", on && "border-primary bg-selected")}>
              {f.label} <span className="type-id text-muted-foreground">{counts[f.id]}</span>
            </Button>
          )
        })}
        {filtered && <Button variant="ghost" onClick={() => router.replace(path, { scroll: false })}>Clear filters</Button>}
      </div>
      <p className="type-id mb-1 text-muted-foreground" role="status">{rows.length} of {state.keys.length} keys shown</p>

      {rows.length === 0 ? (
        <EmptyState
          title="No key matches"
          description="Nothing fits this search and these filters together."
          action={<Button variant="outline" onClick={() => router.replace(path, { scroll: false })}>Clear filters</Button>}
        />
      ) : (
        <>
          <div className="hidden md:block">
            <table className="w-full border-b text-left">
              <thead>
                <tr className="border-b border-foreground">
                  {COLS.map((c) => (
                    <th key={c.id} scope="col" aria-sort={sort === c.id ? (desc ? "descending" : "ascending") : "none"} className={cn("type-group h-9 pr-3 font-normal", c.id === "id" && "w-[var(--gutter)] whitespace-nowrap")}>
                      <button type="button" className={cn("motion-state rounded-chip hover:text-foreground", sort === c.id && "text-foreground underline underline-offset-4")} onClick={() => set(sort === c.id ? { dir: desc ? "" : "desc" } : { sort: c.id === "id" ? "" : c.id, dir: "" })}>
                        {c.label}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((k) => (
                  <tr key={k.id} onClick={() => router.push(`/keys/record?id=${k.id}`)} className="motion-state h-[38px] cursor-pointer hover:bg-muted">
                    <td className="py-1.5 pr-3"><KeyRef id={k.id} /></td>
                    <td className="max-w-[16rem] truncate py-1.5 pr-3"><span className="type-label">{k.name}</span>{k.status !== "active" && <> <StatusBadge status={k.status} /></>}</td>
                    <td className="py-1.5 pr-3">{k.tool}</td>
                    <td className="max-w-[12rem] py-1.5 pr-3"><PersonName name={k.owner} empty="No owner" emptyAlert /></td>
                    <td className="py-1.5 pr-3"><TierBadge tier={k.tier} /></td>
                    <td className="py-1.5 pr-3"><When iso={k.lastUsedAt} /></td>
                    <td className="py-1.5 pr-3"><ExpiresText k={k} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <LedgerList className="md:hidden">
            {rows.map((k) => (
              <LedgerRow key={k.id} gutter={k.id} href={`/keys/record?id=${k.id}`}>
                <p className="flex flex-wrap items-baseline gap-x-2"><span className="type-label">{k.name}</span> <TierBadge tier={k.tier} />{k.status !== "active" && <StatusBadge status={k.status} />}</p>
                <p className="type-meta flex flex-wrap gap-x-2 text-muted-foreground">
                  <span>{k.tool}</span>
                  <PersonName name={k.owner} empty="No owner" emptyAlert />
                  <span>used <When iso={k.lastUsedAt} empty="never" /></span>
                </p>
              </LedgerRow>
            ))}
          </LedgerList>
        </>
      )}
    </>
  )
}
