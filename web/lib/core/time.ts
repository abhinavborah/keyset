// The mock clock is a zone-less ISO string. All math runs in UTC so it never depends on the machine.
export const parseIso = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00Z` : `${iso}Z`)
const fmt = (d: Date) => d.toISOString().slice(0, 19)

export const addHours = (iso: string, h: number) => fmt(new Date(parseIso(iso).getTime() + h * 36e5))
export const addDays = (iso: string, d: number) => addHours(iso, d * 24)

/** Next Monday to Friday at 09:00. */
export function nextWorkingDay(iso: string): string {
  const d = parseIso(iso)
  do d.setUTCDate(d.getUTCDate() + 1)
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6)
  d.setUTCHours(9, 0, 0, 0)
  return fmt(d)
}

/** Whole days from a date to the mock clock. */
export const daysBetween = (now: string, date: string) =>
  Math.round((parseIso(now.slice(0, 10)).getTime() - parseIso(date.slice(0, 10)).getTime()) / 864e5)

/** Days or hours in text such as "14 days" or "4 hours". Returns null when there is no number. */
export function lengthOf(text: string): { days?: number; hours?: number } | null {
  const d = text.match(/(\d+)\s*days?/i)
  if (d) return { days: Number(d[1]) }
  const h = text.match(/(\d+)\s*hours?/i)
  return h ? { hours: Number(h[1]) } : null
}
