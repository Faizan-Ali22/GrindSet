import type { Exercise, SetLog } from './types'

/** "42.5" not "42.50", "40" not "40.0" */
export const kg = (n: number) => String(Math.round(n * 100) / 100)

export const unitLabel = (e: Exercise) => (e.unit === 'sec' ? 'sec' : e.unit === 'min' ? 'min' : e.unit === 'steps' ? 'steps' : 'reps')

/** "40 × 10" or "45 s" for one set */
export function setText(s: Pick<SetLog, 'w' | 'r'>, e: Exercise): string {
  const r = s.r ?? '–'
  if (e.unit === 'sec') return `${r} s`
  if (e.unit === 'min') return `${r} min`
  if (s.w && s.w > 0) return `${kg(s.w)} × ${r}`
  return `${r}`
}

/** "1:05" from seconds */
export function clock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
