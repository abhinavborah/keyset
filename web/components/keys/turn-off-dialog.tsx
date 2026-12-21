"use client"
import { Power } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useStore } from "@/lib/store"
import type { KeyRecord } from "@/lib/types"

/** Confirm turning a key off. Says what stops, and that a key with no owner is paused for 14 days first. */
export function TurnOffDialog({ keyRecord: k, open, onOpenChange }: { keyRecord: KeyRecord; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { dispatch } = useStore()
  const paused = !k.owner && k.status === "active"
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="type-section">{paused ? `Pause ${k.name}?` : `Turn off ${k.name}?`}</DialogTitle>
          <DialogDescription>
            {k.dependsOn ? `This stops: ${k.dependsOn}.` : "Nothing on record depends on this key."}{" "}
            {paused ? "It has no owner, so it is paused for 14 days first, then turned off. You can turn it back on." : "The key is turned off now."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Keep it on</Button>
          <Button variant="danger" onClick={() => { dispatch({ type: "turn_off_key", keyId: k.id }); onOpenChange(false) }}>
            <Power aria-hidden />{paused ? "Pause key" : "Turn off key"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
