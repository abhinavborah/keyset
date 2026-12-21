import { cn } from "@/lib/utils"

/** A sun cut from the harbour painting, with a keyhole in it. The same paint fills the name in the footer. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("inline-grid shrink-0 place-items-center rounded-full bg-[url(/paintings/mark.webp)] bg-cover shadow-[inset_0_0_0_1px_#ffffff40,inset_0_1px_1px_#ffffff66,0_1px_2px_#0f1a3040]", className)}>
      <svg viewBox="0 0 24 24" className="size-full" fill="#171a24"><path d="M10.35 13 8.9 18.3h6.2L13.65 13a3.6 3.6 0 1 0-3.3 0Z" /></svg>
    </span>
  )
}
