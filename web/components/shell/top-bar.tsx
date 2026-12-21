"use client"
import { Clock, RotateCcw } from "lucide-react"
import { usePathname } from "next/navigation"
import { useState } from "react"

import { pageTitles, pathKey } from "./app-sidebar"
import { ViewerSwitcher } from "./viewer-switcher"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { useStore } from "@/lib/store"

const fmt = (iso: string) => {
  const d = new Date(iso)
  const day = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })
  return `${day}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`
}

function ClockMenu() {
  const { state, dispatch } = useStore()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" aria-label={`Mock clock, ${fmt(state.now)}`}>
          <Clock />
          <span className="hidden tabular-nums lg:inline">{fmt(state.now)}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="type-regular">
          <span className="block type-meta text-muted-foreground">Mock clock, nothing is real</span>
          <span className="tabular-nums">{fmt(state.now)}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => dispatch({ type: "advance", to: "next_working_day" })}>Skip to next working day</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => dispatch({ type: "advance", to: "target_passed" })}>Let the target time pass</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ResetButton() {
  const { dispatch } = useStore()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} aria-label="Reset">
        <RotateCcw />
        <span className="hidden lg:inline">Reset</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Reset the demo?</DialogTitle>
            <DialogDescription>All requests, decisions and the clock go back to the starting data.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => { dispatch({ type: "reset" }); setOpen(false) }}>Reset</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

export function TopBar() {
  const title = pageTitles[pathKey(usePathname())] ?? "Key requests"
  return (
    <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-2 border-b bg-background/95 px-3 md:px-6">
      <SidebarTrigger className="-ml-1" />
      <span className="truncate type-strong">{title}</span>
      <div className="ml-auto flex min-w-0 items-center gap-2">
        <ViewerSwitcher />
        <ClockMenu />
        <ResetButton />
      </div>
    </header>
  )
}
