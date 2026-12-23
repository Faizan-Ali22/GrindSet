import type { StyleId, ThemeId } from './themes'

// The data model. Everything GrindSet saves lives in one AppData object in localStorage (see storage.ts).

/** what a set is counted in: reps for most lifts, seconds for the plank, minutes for cardio */
export type Unit = 'reps' | 'sec' | 'min' | 'steps'

export interface Exercise {
  /** stable id; saved logs point at it, so never rename one */
  id: string
  name: string
  /** as written in the plan, e.g. "3 × 8–12" or "3 × 10–12 / arm" */
  scheme: string
  /** how many sets the logger starts with */
  sets: number
  /** rest as written in the plan, e.g. "1.5–2 min" */
  rest: string
  /** what the rest timer counts down after a set */
  restSec: number
  /** which 3D form demo plays; also the key for history, so the same lift on two days shares its progress */
  anim: string
  view: 'side' | 'front'
  muscle: string
  badge?: string
  optional?: boolean
  /** one arm or leg at a time: the weaker side goes first */
  unilateral?: boolean
  unit?: Unit
  cues: string[]
  note?: string
  /** a stand-in for one of the plan's exercises: the id of the exercise it replaces (see src/lib/swaps.ts) */
  slot?: string
  /** done with body weight, so the logger asks for reps only */
  body?: boolean
}

export type DayId = 'day1' | 'day2' | 'day3' | 'day4' | 'day5' | 'rest'

export interface Day {
  id: DayId
  /** one word for tabs: Push, Pull, Legs, Upper, Lower, Rest */
  label: string
  title: string
  focus: string
  exercises: Exercise[]
}

/** one logged set; null means not filled in yet */
export interface SetLog {
  w: number | null
  r: number | null
  done: boolean
}

/** one calendar day of training, keyed by local date "YYYY-MM-DD" */
export interface Session {
  date: string
  day: DayId
  /** exercise id -> its sets */
  sets: Record<string, SetLog[]>
  warmup: boolean
  finisher: boolean
  /** swaps picked for this day: plan exercise id -> the stand-in's key, or 'plan' to undo a weekly swap for the day */
  swaps?: Record<string, string>
}

export interface Settings {
  /** which side starts on one-arm and one-leg lifts */
  weakerSide: 'left' | 'right' | null
  sound: boolean
  haptics: boolean
  /** keep the phone screen on while the Today screen is open */
  keepAwake: boolean
  /** 3D form demos: auto picks by device, low saves battery, off shows the cues only */
  stage: 'auto' | 'low' | 'off'
  /** colour theme, see src/lib/themes.ts */
  theme: ThemeId
  /** surface style (shapes, borders, glass), see src/lib/themes.ts */
  style: StyleId
  /** the weekday Push falls on (0 = Sunday … 6 = Saturday); the rest of the split follows from it */
  startDay: number
  /** the day the last backup file was saved, or null if never */
  lastBackup: string | null
  /** swaps kept for every week: a plan lift's `anim` -> the stand-in's key */
  swaps: Record<string, string>
}

/** a body weight check-in in kg */
export interface WeighIn {
  date: string
  kg: number
}

export interface AppData {
  v: 1
  sessions: Record<string, Session>
  /** body weight check-ins, oldest first, at most one per day */
  weights: WeighIn[]
  settings: Settings
}
