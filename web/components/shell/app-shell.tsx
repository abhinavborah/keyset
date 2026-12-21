"use client"
import { useState } from "react"

import { HandoffBar, HandoffProvider } from "./handoff-bar"
import { AppSidebar } from "./app-sidebar"
import { TopBar } from "./top-bar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"

export function AppShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <TooltipProvider delayDuration={300}>
      <SidebarProvider open={open} onOpenChange={setOpen} style={{ "--sidebar-width": "13rem" } as React.CSSProperties}>
        <a href="#content" className="sr-only z-50 rounded-control bg-background px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
          Skip to content
        </a>
        <HandoffProvider>
        <AppSidebar />
        <SidebarInset className="min-w-0">
          <TopBar />
          <HandoffBar />
          <div id="content" className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-6 md:px-11 md:py-8">
            {children}
          </div>
        </SidebarInset>
        </HandoffProvider>
      </SidebarProvider>
      <Toaster />
    </TooltipProvider>
  )
}
