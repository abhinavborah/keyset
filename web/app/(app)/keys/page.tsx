import type { Metadata } from "next"
import { Suspense } from "react"
import { KeysView } from "@/components/keys/keys-view"

export const metadata: Metadata = { title: "Keys" }

export default function Page() {
  return (
    <Suspense>
      <KeysView />
    </Suspense>
  )
}
