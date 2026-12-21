// Dates in GrindSet are local calendar days written "YYYY-MM-DD", so a session belongs to the day you trained,
// whatever the time zone.

const pad = (n: number) => String(n).padStart(2, '0')

/** local date of `d` as "YYYY-MM-DD" */
export function isoDay(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** the Date at local midnight for "YYYY-MM-DD" */
export function parseDay(day: string): Date {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** "YYYY-MM-DD" moved by `n` days */
export function addDays(day: string, n: number): string {
  const d = parseDay(day)
  d.setDate(d.getDate() + n)
  return isoDay(d)
}

/** 0 = Sunday … 6 = Saturday */
export function weekday(day: string): number {
  return parseDay(day).getDay()
}

/** the first day of the training week that holds `day`: the latest `start` weekday on or before it (Monday by default) */
export function weekStart(day: string, start = 1): string {
  return addDays(day, -((weekday(day) - start + 7) % 7))
}

/** whole days from a to b (b - a) */
export function daysBetween(a: string, b: string): number {
  return Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86_400_000)
}

const SHORT = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
/** "Mon 21 Dec" */
export function shortDate(day: string): string {
  return SHORT.format(parseDay(day))
}
