import type { Metadata } from "next"

import { Landing } from "@/components/landing/landing"
import { BRAND } from "@/lib/brand"

export const metadata: Metadata = {
  title: BRAND,
  description: "A prototype for API key requests: see what a key could do, who decides and by when, and give every old key an owner.",
}

export default function Page() {
  return <Landing />
}
