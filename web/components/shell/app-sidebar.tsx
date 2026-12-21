"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"

import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar"
import { useStore, waitingOn } from "@/lib/store"

export function useNavCounts() {
  const { state } = useStore()
  const w = waitingOn(state, state.viewer)
  return { approvals: w.requests.length + w.reviews.length, claims: w.claims.length }
}

export const pageTitles: Record<string, string> = {
  "/": "Home", "/chat": "Chat", "/approvals": "Approvals", "/keys": "Keys", "/keys/record": "Key record", "/claims": "Claims",
}

export function pathKey(pathname: string) {
  return pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname
}

export function AppSidebar() {
  const path = pathKey(usePathname())
  const { setOpenMobile } = useSidebar()
  const counts = useNavCounts()
  const groups = [
    { label: "Work", items: [{ href: "/", label: "Home" }, { href: "/chat", label: "Chat" }, { href: "/approvals", label: "Approvals", count: counts.approvals }] },
    { label: "Inventory", items: [{ href: "/keys", label: "Keys" }, { href: "/claims", label: "Claims", count: counts.claims }] },
  ]
  return (
    <Sidebar>
      <SidebarHeader className="px-5 pt-5 pb-3">
        <span className="type-wordmark">Key requests</span>
      </SidebarHeader>
      <SidebarContent className="gap-0 px-3 pb-2">
        {groups.map((g, i) => (
          <SidebarGroup key={g.label} className={i ? "mt-3 border-t p-0 pt-3" : "p-0"}>
            <SidebarGroupContent>
              <SidebarMenu>
                {g.items.map((it) => (
                  <SidebarMenuItem key={it.href}>
                    <SidebarMenuButton
                      asChild
                      isActive={it.href === "/" ? path === "/" : path.startsWith(it.href)}
                      className="motion-state type-regular h-8 justify-between rounded-control px-2.5 text-muted-foreground data-[active=true]:text-foreground data-[active=true]:font-medium"
                    >
                      <Link href={it.href} onClick={() => setOpenMobile(false)}>
                        <span>{it.label}</span>
                        {!!it.count && <span className="type-id" aria-label={`${it.count} waiting`}>{it.count}</span>}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  )
}
