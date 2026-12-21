"use client"
import { Home, KeyRound, MessageSquare, ShieldCheck, UserRoundCheck } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { PersonName } from "@/components/domain/people"
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, useSidebar,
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
    { label: "Requests", items: [{ href: "/", label: "Home", icon: Home }, { href: "/chat", label: "Chat", icon: MessageSquare }] },
    { label: "Decide", items: [{ href: "/approvals", label: "Approvals", icon: ShieldCheck, count: counts.approvals }] },
    { label: "Keys", items: [{ href: "/keys", label: "Keys", icon: KeyRound }, { href: "/claims", label: "Claims", icon: UserRoundCheck, count: counts.claims }] },
  ]
  return (
    <Sidebar>
      <SidebarHeader className="h-12 justify-center border-b px-4">
        <div className="flex items-center gap-2">
          <span aria-hidden className="grid size-6 place-items-center rounded-md bg-primary text-primary-foreground">
            <KeyRound className="size-3.5" />
          </span>
          <span className="font-semibold tracking-tight">Key requests</span>
        </div>
      </SidebarHeader>
      <SidebarContent className="px-2 py-2">
        {groups.map((g) => (
          <SidebarGroup key={g.label} className="p-1">
            <SidebarGroupLabel className="h-6 text-2xs font-semibold tracking-wider uppercase">{g.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {g.items.map((it) => (
                  <SidebarMenuItem key={it.href}>
                    <SidebarMenuButton asChild isActive={it.href === "/" ? path === "/" : path.startsWith(it.href)}>
                      <Link href={it.href} onClick={() => setOpenMobile(false)}>
                        <it.icon />
                        <span>{it.label}</span>
                      </Link>
                    </SidebarMenuButton>
                    {!!it.count && <SidebarMenuBadge className="bg-primary px-1.5 text-primary-foreground tabular-nums">{it.count}</SidebarMenuBadge>}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="border-t px-4 py-3">
        <p className="text-xs text-sidebar-foreground/70">Viewing as</p>
        <PersonName name={state.viewer} avatar className="font-medium" />
      </SidebarFooter>
    </Sidebar>
  )
}
