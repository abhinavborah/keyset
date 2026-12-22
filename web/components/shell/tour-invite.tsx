"use client"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { pathKey } from "./app-sidebar"
import { startTour, tourOffered, markOffered, stopOffers } from "./tour"
import { tourIntro } from "./tour-steps"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

/** The first time each app page opens, a small dialog offers its tour, so nobody misses "Show the tour". */
export function TourInvite() {
  const page = pathKey(usePathname())
  const [open, setOpen] = useState<string | null>(null)
  const yes = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!tourIntro[page] || tourOffered(page)) return
    // Wait for the page to settle; another open dialog (a request form, a confirm) wins.
    const t = setTimeout(() => { if (!document.querySelector('[role="dialog"], [role="alertdialog"]')) setOpen(page) }, 700)
    return () => clearTimeout(t)
  }, [page])
  const intro = open ? tourIntro[open] : null
  const close = (show: boolean) => {
    if (!open) return
    markOffered(open)
    setOpen(null)
    if (show) setTimeout(() => startTour(open), 250)
  }
  return (
    <Dialog open={!!intro} onOpenChange={(o) => { if (!o) close(false) }}>
      {intro && (
        <DialogContent
          className="sm:max-w-[420px]"
          onOpenAutoFocus={(e) => { e.preventDefault(); yes.current?.focus() }}
          // Nothing opened the dialog, so the focus goes to the page content and not to the top of the document.
          onCloseAutoFocus={(e) => { e.preventDefault(); document.getElementById("content")?.focus() }}
        >
          <DialogHeader>
            <DialogTitle>A short tour of {intro.name}?</DialogTitle>
            <DialogDescription>{intro.text} The tour takes under a minute. You can start it again from Show the tour in the menu.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button variant="ghost" onClick={() => { stopOffers(); close(false) }}>Do not offer tours</Button>
            <div className="flex gap-2 max-sm:flex-col-reverse">
              <Button variant="outline" onClick={() => close(false)}>Not now</Button>
              <Button ref={yes} onClick={() => close(true)}>Show me</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  )
}
