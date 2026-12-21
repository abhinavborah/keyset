"use client"
import { Menu } from "lucide-react"

import { PersonAvatar } from "@/components/domain/person"
import { ViewerSwitcher } from "./viewer-switcher"
import { Button } from "@/components/ui/button"
import { useSidebar } from "@/components/ui/sidebar"
import { useStore } from "@/lib/store"

/** Phones only: a slim bar with the menu, the page name and the account avatar. Desktop has the sidebar instead. */
export function TopBar() {
  const { state } = useStore()
  const { setOpenMobile } = useSidebar()
  return (
    <header className="flex h-12 shrink-0 items-center gap-1 border-b px-1.5 md:hidden">
      <Button variant="ghost" size="icon" className="size-11" aria-label="Open menu" data-tour="menu" onClick={() => setOpenMobile(true)}><Menu /></Button>
      {/* The page H1 sits right below on phones, so the bar does not repeat it. */}
      <div className="flex-1" />
      <ViewerSwitcher side="bottom" align="end">
        <button type="button" data-tour="account" aria-label={`Viewing as ${state.viewer}. Change person`} className="motion-state grid size-11 place-items-center rounded-full hover:bg-muted aria-expanded:bg-muted">
          <PersonAvatar name={state.viewer} size={30} />
        </button>
      </ViewerSwitcher>
    </header>
  )
}
