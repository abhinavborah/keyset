import { KeyRound } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"

/** Any address the app does not have. One way back. */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-svh max-w-[560px] flex-col items-start justify-center gap-5 px-6 py-16">
      <span className="grid size-[34px] place-items-center rounded-control bg-primary text-primary-foreground"><KeyRound className="size-[18px]" strokeWidth={1.75} /></span>
      <h1 className="type-title">There is no page at this address</h1>
      <p className="type-read max-w-[34em] text-muted-foreground">The link may be old, or mistyped. Your requests and keys are safe. Go back to Home to continue.</p>
      <Button asChild size="lg"><Link href="/home">Go to Home</Link></Button>
    </main>
  )
}
