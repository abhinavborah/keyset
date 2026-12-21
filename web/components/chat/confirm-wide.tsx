"use client"
import { X } from "lucide-react"

import { CheckList } from "@/components/domain/check-list"
import { Button } from "./touch"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { Grant } from "@/lib/types"

/** Same words as the confirm in Approvals. Asked before a wide grant is approved while a narrower one is on offer. */
export function ConfirmWide({ open, onOpenChange, asked, onConfirm }: { open: boolean; onOpenChange: (o: boolean) => void; asked: Grant; onConfirm: () => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Approve the whole grant?</DialogTitle>
          <DialogDescription>A narrower grant is on offer. As asked, the key could reach this for {asked.duration}:</DialogDescription>
        </DialogHeader>
        <CheckList can={asked.can.map((c) => c.text)} warn={asked.can.map((c) => !!c.risk)} />
        <DialogFooter>
          <DialogClose asChild><Button variant="outline"><X aria-hidden />Go back</Button></DialogClose>
          <Button variant="danger" onClick={onConfirm}>Approve as asked</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
