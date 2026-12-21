import { Suspense } from "react"
import { RecordView } from "@/components/keys/record-view"

export default function Page() {
  return (
    <Suspense>
      <RecordView />
    </Suspense>
  )
}
