import { cn } from "@/lib/utils"

const tints = [
  ["#dcf3e6", "#17593a"], ["#fdebcb", "#7a4a00"], ["#e6e4fd", "#443a9c"],
  ["#d9eefb", "#155a80"], ["#fde2df", "#96302a"], ["#eceef2", "#454b58"],
]

/** Initials on a tint picked from the name, so one person always has one colour. Decorative: the name sits beside it. */
export function PersonAvatar({ name, size = 28, className }: { name: string; size?: number; className?: string }) {
  const [bg, fg] = tints[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % tints.length]
  const initials = name.split(" ").map((w) => w[0]).join("").slice(0, 2)
  return (
    <span
      aria-hidden
      data-slot="person-avatar"
      className={cn("sheen inline-grid shrink-0 place-items-center rounded-full font-semibold tracking-[0.01em] select-none", className)}
      style={{ width: size, height: size, backgroundColor: bg, color: fg, fontSize: size * 0.38 }}
    >
      {size >= 24 && initials}
    </span>
  )
}
