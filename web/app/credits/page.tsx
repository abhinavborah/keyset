import { ChevronLeft } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = { title: "Credits" }

const paintings = [
  ["Claude Lorrain", "Seaport at Sunset, 1639", "Louvre, Paris"],
  ["Pietro Perugino", "Delivery of the Keys, about 1481", "Sistine Chapel, Vatican"],
  ["J. M. W. Turner", "The Fighting Temeraire, 1839", "National Gallery, London"],
  ["Caspar David Friedrich", "Wanderer above the Sea of Fog, about 1818", "Kunsthalle, Hamburg"],
]

/** Picture and type credits. They live here, away from the landing page. */
export default function Credits() {
  return (
    <main className="mx-auto min-h-svh max-w-[720px] px-6 py-14">
      <Link href="/" className="type-meta inline-flex min-h-11 items-center gap-0.5 text-muted-foreground hover:text-foreground"><ChevronLeft aria-hidden size={15} strokeWidth={1.75} />Back</Link>
      <h1 className="type-title mt-3">Credits</h1>
      <h2 className="type-label mt-9 text-[15px]">Paintings, all in the public domain</h2>
      <ul className="mt-3 divide-y rounded-xl border bg-card px-5 shadow-card">
        {paintings.map(([who, what, where]) => (
          <li key={who} className="grid gap-x-6 py-3.5 sm:grid-cols-[1fr_auto]"><span><span className="type-label">{who}</span>, {what}</span><span className="text-muted-foreground">{where}</span></li>
        ))}
      </ul>
      <h2 className="type-label mt-9 text-[15px]">Typefaces</h2>
      <p className="mt-2 text-muted-foreground">Switzer and Gambarino by Indian Type Foundry, from Fontshare. Newsreader and Fragment Mono under the SIL Open Font License.</p>
    </main>
  )
}
