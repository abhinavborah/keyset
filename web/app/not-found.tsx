import Link from "next/link"

import { Painting } from "@/components/art/painting"
import { Button } from "@/components/ui/button"

/** Any address the app does not have. One way back. */
export default function NotFound() {
  return (
    <main className="grid min-h-svh bg-background md:grid-cols-2">
      <div className="flex flex-col items-start justify-center gap-5 px-6 py-14 md:px-14">
        <h1 className="type-title">There is no page at this address</h1>
        <p className="type-read max-w-[34em] text-muted-foreground">The link may be old, or mistyped. Your requests and keys are safe. Go back to Home to continue.</p>
        <Button asChild size="lg"><Link href="/home">Go to Home</Link></Button>
      </div>
      <Painting name="wanderer" y={0.35} motion="drift" className="min-h-[320px] max-md:order-first" />
    </main>
  )
}
