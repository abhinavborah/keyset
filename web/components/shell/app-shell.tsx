"use client"
import { useState } from "react"

import { HandoffBar, HandoffProvider, useHandoffOpen } from "./handoff-bar"
import { AppSidebar } from "./app-sidebar"
import { TopBar } from "./top-bar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"

/** The panel: one rounded white-ish sheet. Pages fill it. PageBody and SplitPage scroll inside it. */
function Panel({ children }: { children: React.ReactNode }) {
  const open = useHandoffOpen()
  return (
    <SidebarInset
      className="min-h-0 min-w-0 overflow-hidden md:peer-data-[variant=inset]:rounded-panel md:peer-data-[variant=inset]:border md:peer-data-[variant=inset]:bg-card md:peer-data-[variant=inset]:shadow-[0_1px_3px_#1c1b1808] max-md:bg-card"
      style={{ "--handoff-space": open ? "64px" : "0px" } as React.CSSProperties}
    >
      <TopBar />
      <div id="content" className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</div>
      <HandoffBar />
    </SidebarInset>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <TooltipProvider delayDuration={300}>
      <SidebarProvider open={open} onOpenChange={setOpen} className="h-svh min-h-0 bg-sidebar" style={{ "--sidebar-width": "236px" } as React.CSSProperties}>
        <a href="#content" className="sr-only z-50 rounded-control bg-background px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
          Skip to content
        </a>
        <HandoffProvider>
          <AppSidebar />
          <Panel>{children}</Panel>
        </HandoffProvider>
      </SidebarProvider>
      <Toaster />
    </TooltipProvider>
  )
}
