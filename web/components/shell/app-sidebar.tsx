"use client"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { PersonName } from "@/components/domain/people"
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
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
  const { state } = useStore()
  const { setOpenMobile } = useSidebar()
  const counts = useNavCounts()
  const groups = [
    { label: "Work", items: [{ href: "/", label: "Home" }, { href: "/chat", label: "Chat" }, { href: "/approvals", label: "Approvals", count: counts.approvals }] },
    { label: "Inventory", items: [{ href: "/keys", label: "Keys" }, { href: "/claims", label: "Claims", count: counts.claims }] },
  ]
  return (
    <Sidebar>
      <SidebarHeader className="px-4 pt-4 pb-0">
        <span className="type-section">Key requests</span>
      </SidebarHeader>
      <SidebarContent className="px-2 pb-2">
        {groups.map((g) => (
          <SidebarGroup key={g.label} className="p-1 pt-3">
            <SidebarGroupLabel className="type-group h-6 px-2">{g.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {g.items.map((it) => (
                  <SidebarMenuItem key={it.href}>
                    <SidebarMenuButton asChild isActive={it.href === "/" ? path === "/" : path.startsWith(it.href)} className="motion-state type-regular data-[active=true]:type-label justify-between text-sm">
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
      <SidebarFooter className="border-t px-4 py-3">
        <p className="type-group">Viewing as</p>
        <PersonName name={state.viewer} className="type-label" />
      </SidebarFooter>
    </Sidebar>
  )
}
