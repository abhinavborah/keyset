import { cn } from "@/lib/utils"

const tints = [
  ["#dfe8df", "#2f4a3a"], ["#f1e3cf", "#6b4a16"], ["#e6e1ee", "#4d4168"],
  ["#dde7ec", "#2c4d5c"], ["#f0dcd6", "#7a3526"], ["#e8e6d4", "#565126"],
]

/** Initials on a tint picked from the name, so one person always has one colour. Decorative: the name sits beside it. */
export function PersonAvatar({ name, size = 28, className }: { name: string; size?: number; className?: string }) {
  const [bg, fg] = tints[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % tints.length]
  const initials = name.split(" ").map((w) => w[0]).join("").slice(0, 2)
  return (
    <span
      aria-hidden
      data-slot="person-avatar"
      className={cn("inline-grid shrink-0 place-items-center rounded-full font-semibold tracking-[0.01em] select-none", className)}
      style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.38 }}
    >
      {initials}
    </span>
  )
}
