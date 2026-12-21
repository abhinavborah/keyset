import type { Metadata } from "next"
import { Suspense } from "react"
import { RecordView } from "@/components/keys/record-view"

export const metadata: Metadata = { title: "Key record" }

export default function Page() {
  return (
    <Suspense>
      <RecordView />
    </Suspense>
  )
}
