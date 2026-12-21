import { DAYS, FINISHER, WARMUP } from '../data/plan'
import type { Day, DayId, Exercise } from './types'
import { weekday } from './dates'

const TRAINING = DAYS.filter((d) => d.id !== 'rest')
const REST = DAYS.find((d) => d.id === 'rest')!

/**
 * the plan day for a calendar day. Push falls on `start` (0 = Sunday … 6 = Saturday, Monday by default),
 * then Pull, Legs, Upper and Lower on the days after it, then two rest days.
 */
export function dayFor(date: string, start = 1): Day {
  const i = (weekday(date) - start + 7) % 7
  return TRAINING[i] ?? REST
}

/** the weekdays a plan day falls on when Push is on `start`: one for a training day, two for rest */
export function weekdaysOf(id: DayId, start = 1): number[] {
  if (id === 'rest') return [TRAINING.length, TRAINING.length + 1].map((i) => (start + i) % 7)
  return [(start + TRAINING.findIndex((d) => d.id === id)) % 7]
}

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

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
