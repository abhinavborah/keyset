import Link from "next/link"

import { Button } from "@/components/ui/button"

export function Landing() {
  return (
    <main className="grid min-h-svh place-content-center gap-4 text-center">
      <h1 className="type-title">Key requests</h1>
      <Button asChild><Link href="/home">Open the app</Link></Button>
    </main>
  )
}
