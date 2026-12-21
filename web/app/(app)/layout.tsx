import { AppShell } from "@/components/shell/app-shell"
import { StoreProvider } from "@/lib/store"

export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <StoreProvider>
      <AppShell>{children}</AppShell>
    </StoreProvider>
  )
}
