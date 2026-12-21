import { DAYS, FINISHER, WARMUP } from '../data/plan'
import type { Day, DayId, Exercise } from './types'
import { weekday } from './dates'

/** the plan day for a calendar day: Monday Push … Friday Lower, weekend Rest */
export function dayFor(date: string): Day {
  const wd = weekday(date)
  return DAYS.find((d) => d.weekdays.includes(wd)) ?? DAYS[DAYS.length - 1]
}

export function dayById(id: DayId): Day {
  return DAYS.find((d) => d.id === id) ?? DAYS[0]
}

/** every exercise in the plan by id, warm-up and finisher included */
export const EXERCISES: Record<string, Exercise> = Object.fromEntries(
  [WARMUP, FINISHER, ...DAYS.flatMap((d) => d.exercises)].map((e) => [e.id, e]),
)

export const isTrainingDay = (d: Day) => d.id !== 'rest'

/** the exercises that count toward clearing the day (optional ones don't) */
export const required = (d: Day) => d.exercises.filter((e) => !e.optional)

/** lowest and highest target from a scheme: "3 × 8–12" -> 8..12, "3 × 30–45 sec" -> 30..45, "3 × 12" -> 12..12 */
export function targetRange(scheme: string): { min: number; max: number } | null {
  const part = scheme.split('×')[1] ?? ''
  const nums = [...part.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0]))
  if (!nums.length) return null
  return { min: nums[0], max: nums[1] ?? nums[0] }
}

/** fewest sets the scheme asks for: "2–3 × 10–12" -> 2, "3 × 8–12" -> 3, "15 min" -> 1 */
export function minSets(e: Exercise): number {
  const m = e.scheme.match(/^\s*(\d+)\s*(?:–\s*\d+\s*)?×/)
  return m ? Number(m[1]) : 1
}
