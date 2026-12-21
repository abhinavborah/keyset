import type { KeyRecord } from "@/lib/types"

/** The text under the Keys title: what is missing, and why it matters. */
export function GapSummary({ keys }: { keys: KeyRecord[] }) {
  const noOwner = keys.filter((k) => !k.owner).length
  const noPurpose = keys.filter((k) => !k.purpose.trim()).length
  const both = keys.filter((k) => !k.owner && !k.purpose.trim()).length
  return <p className="type-read mt-2 max-w-[62ch] text-muted-foreground">{`${noOwner} have no owner and ${noPurpose} have no purpose${both ? `, ${both} lack both` : ""}. A key nobody owns cannot be reviewed, renewed or switched off safely.`}</p>
}
