"use client"
import { ChevronDown, ChevronsUpDown, Clock, Home, Inbox, KeyRound, MessageSquare, RotateCcw, Route, UserCheck } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"

import { PersonAvatar } from "@/components/domain/person"
import { startTour } from "./tour"
import { ViewerSwitcher } from "./viewer-switcher"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Sidebar, useSidebar } from "@/components/ui/sidebar"
import { openRenewals } from "@/components/chat/rules"
import { canDo, nextKeyDate, people, useStore, waitingOn } from "@/lib/store"
import { cn } from "@/lib/utils"
import { ThemeSwitch } from "@/components/theme-switch"
import { BrandMark } from "@/components/brand-mark"
import { BRAND } from "@/lib/brand"

export function useNavCounts() {
  const { state } = useStore()
  const w = waitingOn(state, state.viewer)
  return { approvals: w.requests.length + w.reviews.length, claims: w.claims.length, renewals: openRenewals(state, state.viewer).length }
}

export const pageTitles: Record<string, string> = {
  "/home": "Home", "/chat": "Chat", "/approvals": "Approvals", "/keys": "Keys", "/keys/record": "Key record", "/claims": "Claims",
}

export function pathKey(pathname: string) {
  return pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname
}

/** The wordmark: the key tile and the name. It links to the landing page. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("motion-state type-wordmark -mx-1.5 flex items-center gap-[9px] rounded-control px-1.5 py-1 hover:bg-hover", className)}>
      <BrandMark className="size-6" />
      {BRAND}
    </Link>
  )
}

const YUKI = "Yuki Tanaka"
const NEXT_WORDS = { reminder: "Go to the next key reminder", end_date: "Go to the next key end date", grace_end: "Go to the end of a grace period", handover_limit: "Go to the end of a handover" } as const

const fmt = (iso: string) => {
  const d = new Date(iso)
  return `${d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
}

/** The mock clock menu and Reset (with a confirm). Both are for the demo only. */
function DemoBox() {
  const { state, dispatch } = useStore()
  const [confirm, setConfirm] = useState(false)
  const { setOpenMobile } = useSidebar()
  const page = pathKey(usePathname())
  const showTour = () => {
    setOpenMobile(false)
    // The phone menu needs a moment to close, so the tour finds the page and not the menu.
    setTimeout(() => startTour(page), 350)
  }
  const next = nextKeyDate(state)
  const nextCan = canDo(state, { type: "advance", to: "next_key_date" })
  const claimCan = canDo(state, { type: "advance", to: "claim_limit" })
  const yuki = canDo(state, { type: "person_left", person: YUKI })
  const row = "motion-state type-meta flex h-8 w-full items-center gap-2 rounded-control px-1.5 text-left text-muted-foreground hover:bg-hover hover:text-foreground max-md:h-11"
  return (
    <div data-tour="demo" className="mb-2.5 rounded-[10px] border border-dashed border-foreground/20 p-1.5">
      <DropdownMenu>
        <DropdownMenuTrigger className={cn(row, "justify-between")} aria-label={`Mock clock, ${fmt(state.now)}`}>
          <span className="flex items-center gap-2"><Clock aria-hidden size={14} strokeWidth={1.75} />{fmt(state.now)}</span>
          <ChevronDown aria-hidden size={14} strokeWidth={1.75} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top" className="w-64 max-w-[calc(100vw-1.5rem)]">
          <DropdownMenuLabel className="type-regular">
            <span className="type-meta block text-muted-foreground">Mock clock, nothing is real</span>
            <span>{fmt(state.now)}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => dispatch({ type: "advance", to: "next_working_day" })}>Skip to next working day</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => dispatch({ type: "advance", to: "target_passed" })}>Let the time limit pass</DropdownMenuItem>
          <DropdownMenuItem disabled={!nextCan.ok} onSelect={() => dispatch({ type: "advance", to: "next_key_date" })} className="flex-col items-start gap-0">
            {next ? NEXT_WORDS[next.kind] : "Go to the next key reminder"}
            {!nextCan.ok && <span className="type-meta text-muted-foreground">{nextCan.reason}</span>}
          </DropdownMenuItem>
          <DropdownMenuItem disabled={!claimCan.ok} onSelect={() => dispatch({ type: "advance", to: "claim_limit" })} className="flex-col items-start gap-0">
            Go to the claim limit
            {!claimCan.ok && <span className="type-meta text-muted-foreground">{claimCan.reason}</span>}
          </DropdownMenuItem>
          {!state.left.includes(YUKI) && (
            <DropdownMenuItem disabled={!yuki.ok} onSelect={() => dispatch({ type: "person_left", person: YUKI })} className="flex-col items-start gap-0">
              {YUKI} leaves
              {!yuki.ok && <span className="type-meta text-muted-foreground">{yuki.reason}</span>}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <button type="button" className={row} onClick={showTour}>
        <Route aria-hidden size={14} strokeWidth={1.75} />Show the tour
      </button>
      <button type="button" className={row} onClick={() => setConfirm(true)}>
        <RotateCcw aria-hidden size={14} strokeWidth={1.75} />Reset the demo
      </button>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Reset the demo?</DialogTitle>
            <DialogDescription>All requests, decisions and the clock go back to the starting data.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button onClick={() => { dispatch({ type: "reset" }); setConfirm(false) }}>Reset</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** The account card. It opens the "Viewing as" switcher. */
function AccountCard() {
  const { state } = useStore()
  const me = people.find((p) => p.name === state.viewer)
  return (
    <ViewerSwitcher>
      <button type="button" data-tour="account" aria-label={`Viewing as ${state.viewer}. Change person`} className="motion-state flex w-full items-center gap-2.5 rounded-[10px] border bg-card p-2.5 text-left shadow-card hover:bg-hover aria-expanded:bg-muted max-md:min-h-11">
        <PersonAvatar name={state.viewer} size={32} />
        <span className="min-w-0 flex-1">
          <span className="type-label block truncate">{state.viewer}</span>
          <span className="type-meta block truncate text-muted-foreground">{me?.role}</span>
        </span>
        <ChevronsUpDown aria-hidden size={15} strokeWidth={1.75} className="shrink-0 text-muted-foreground" />
      </button>
    </ViewerSwitcher>
  )
}

const nav = [
  { href: "/home", label: "Home", Icon: Home },
  { href: "/chat", label: "Chat", Icon: MessageSquare, count: "chat" },
  { href: "/approvals", label: "Approvals", Icon: Inbox, count: "approvals" },
  { group: "Inventory" },
  { href: "/keys", label: "Keys", Icon: KeyRound },
  { href: "/claims", label: "Claims", Icon: UserCheck, count: "claims" },
] as const

export function AppSidebar() {
  const path = pathKey(usePathname())
  const { setOpenMobile } = useSidebar()
  const counts = useNavCounts()
  // Keybot posts one card for approvals and one for claims, and one card for each renewal, so Chat counts the cards that have something waiting.
  const n: Record<string, number> = { approvals: counts.approvals, claims: counts.claims, chat: (counts.approvals ? 1 : 0) + (counts.claims ? 1 : 0) + counts.renewals }
  return (
    <Sidebar variant="inset" className="[&_[data-slot=sidebar-inner]]:bg-transparent">
      <div className="flex h-full min-h-0 flex-col px-1.5 pt-2 pb-1">
        <div className="px-2.5 pt-1.5 pb-4"><Wordmark /></div>
        <nav aria-label="Main" className="flex-1 overflow-y-auto px-1">
          {nav.map((it, i) =>
            "group" in it ? (
              <p key={it.group} className="type-meta px-2.5 pt-3.5 pb-1.5 text-muted-foreground/90">{it.group}</p>
            ) : (
              <Link
                key={it.href}
                href={it.href}
                onClick={() => setOpenMobile(false)}
                aria-current={path.startsWith(it.href) ? "page" : undefined}
                className={cn(
                  "group/nav motion-state mb-0.5 flex h-[34px] items-center gap-2.5 rounded-control px-2.5 text-muted-foreground hover:bg-hover hover:text-foreground max-md:h-11",
                  "aria-[current=page]:bg-card aria-[current=page]:text-foreground aria-[current=page]:font-medium aria-[current=page]:shadow-[0_0_0_1px_var(--border),0_1px_2px_#1c1b180d]",
                  "[&[aria-current=page]_svg]:text-primary",
                )}
                data-nav={i}
                data-tour={it.label.toLowerCase()}
              >
                <it.Icon aria-hidden className="transition-transform duration-200 ease-(--ease) group-hover/nav:scale-110" size={17} strokeWidth={1.75} />
                {it.label}
                {"count" in it && !!n[it.count] && (
                  <span key={n[it.count]} aria-label={`${n[it.count]} waiting`} className={cn("pop type-id ml-auto grid h-5 min-w-5 place-items-center rounded-full px-1.5 font-medium", it.count === "approvals" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{n[it.count]}</span>
                )}
              </Link>
            ),
          )}
        </nav>
        <div className="px-1 pb-1">
          <DemoBox />
          <ThemeSwitch className="mb-2.5" />
          <AccountCard />
        </div>
      </div>
    </Sidebar>
  )
}
