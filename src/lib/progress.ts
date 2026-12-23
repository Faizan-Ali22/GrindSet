// Progress, XP and levels. Everything here is worked out from the saved sessions each time, never stored,
// so the numbers can't drift from the log and an import or a deleted set is always counted right.
import type { AppData, Exercise, Session, SetLog } from './types'
import { addDays, isoDay, weekStart } from './dates'
import { exerciseById, slotDone } from './swaps'
import { MOVES } from '../data/moves'
import { dayById, dayFor, isTrainingDay, minSets, required, targetRange } from './schedule'

export const XP = { set: 10, warmup: 20, finisher: 30, clear: 100, restClear: 40, record: 25 } as const

export const doneSets = (sets: SetLog[] | undefined) => (sets ?? []).filter((s) => s.done)

/** how strong a set is: estimated one-rep max (Epley) when weighted, else the reps or seconds themselves */
export function setScore(s: SetLog): number {
  const r = s.r ?? 0
  if (s.w && s.w > 0) return s.w * (1 + r / 30)
  return r
}

/** every required exercise of the day has at least its minimum sets done, with the plan's exercise or a stand-in */
export function isCleared(session: Session): boolean {
  const day = dayById(session.day)
  return required(day).every((e) => slotDone(session, e.id).length >= minSets(e))
}

/** any work at all logged that day */
export function trained(session: Session | undefined): boolean {
  if (!session) return false
  return session.warmup || session.finisher || Object.values(session.sets).some((l) => l.some((s) => s.done))
}

const byDate = (data: AppData) => Object.values(data.sessions).sort((a, b) => a.date.localeCompare(b.date))

/** for each date, the lifts (by anim key) where a done set beat every earlier one */
export function records(data: AppData): Map<string, Set<string>> {
  const best = new Map<string, number>()
  const out = new Map<string, Set<string>>()
  for (const s of byDate(data)) {
    const today = new Map<string, number>()
    for (const [id, list] of Object.entries(s.sets)) {
      const e = exerciseById(id)
      if (!e) continue
      for (const set of doneSets(list)) today.set(e.anim, Math.max(today.get(e.anim) ?? 0, setScore(set)))
    }
    for (const [move, score] of today) {
      const prev = best.get(move)
      if (prev !== undefined && score > prev + 1e-9) {
        if (!out.has(s.date)) out.set(s.date, new Set())
        out.get(s.date)!.add(move)
      }
      if (prev === undefined || score > prev) best.set(move, score)
    }
  }
  return out
}

/** XP earned by one session; `prCount` is how many records it set */
export function sessionXp(s: Session, prCount = 0): number {
  let xp = 0
  for (const list of Object.values(s.sets)) xp += doneSets(list).length * XP.set
  if (s.warmup) xp += XP.warmup
  if (s.finisher) xp += XP.finisher
  if (isCleared(s)) xp += s.day === 'rest' ? XP.restClear : XP.clear
  return xp + prCount * XP.record
}

export function totalXp(data: AppData): number {
  const prs = records(data)
  return byDate(data).reduce((sum, s) => sum + sessionXp(s, prs.get(s.date)?.size ?? 0), 0)
}

/** XP needed to reach `level`: 0, 100, 300, 600, 1000 … (each level needs 100 more than the last) */
export const levelFloor = (level: number) => 50 * level * (level - 1)

export function levelOf(xp: number): { level: number; into: number; span: number } {
  const level = Math.max(1, Math.floor((1 + Math.sqrt(1 + (8 * Math.max(0, xp)) / 100)) / 2))
  const floor = levelFloor(level)
  return { level, into: xp - floor, span: levelFloor(level + 1) - floor }
}

export const TIERS = [
  { from: 1, name: 'Rookie' },
  { from: 5, name: 'Iron' },
  { from: 10, name: 'Steel' },
  { from: 20, name: 'Titan' },
  { from: 35, name: 'Apex' },
] as const

export const tierOf = (level: number) => [...TIERS].reverse().find((t) => level >= t.from)!.name

/**
 * Days in a row with work logged. A rest day with nothing logged neither counts nor breaks it, and today
 * only counts once something is logged, so an untouched morning doesn't reset it. Rest days follow the
 * chosen Push day, so moving it never makes old logs disappear: a logged day always counts.
 */
export function streak(data: AppData, today = isoDay()): number {
  const start = data.settings.startDay
  let n = 0
  let day = today
  if (!trained(data.sessions[today])) day = addDays(today, -1)
  for (let i = 0; i < 800; i++, day = addDays(day, -1)) {
    if (trained(data.sessions[day])) n++
    else if (isTrainingDay(dayFor(day, start))) break
  }
  return n
}

export type DayStatus = 'cleared' | 'partial' | 'missed' | 'today' | 'upcoming' | 'rest'

/** the seven days of the training week holding `today`, Push day first, each with how it went */
export function weekStatus(data: AppData, today = isoDay()): { date: string; label: string; status: DayStatus }[] {
  const first = weekStart(today, data.settings.startDay)
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(first, i)
    const s = data.sessions[date]
    // the workout actually done (or picked for today), which isn't always the planned one
    const day = s && (trained(s) || date === today) ? dayById(s.day) : dayFor(date, data.settings.startDay)
    let status: DayStatus
    if (s && isTrainingDay(day) && isCleared(s)) status = 'cleared'
    else if (trained(s)) status = 'partial'
    else if (date === today) status = 'today'
    else if (date > today) status = isTrainingDay(day) ? 'upcoming' : 'rest'
    else status = isTrainingDay(day) ? 'missed' : 'rest'
    return { date, label: day.label, status }
  })
}

export interface Entry {
  date: string
  sets: SetLog[]
}

/** every day a lift (by anim key) was done, oldest first, with its done sets */
export function history(data: AppData, move: string): Entry[] {
  const out: Entry[] = []
  for (const s of byDate(data)) {
    const sets = Object.entries(s.sets)
      .filter(([id]) => exerciseById(id)?.anim === move)
      .flatMap(([, l]) => doneSets(l))
    if (sets.length) out.push({ date: s.date, sets })
  }
  return out
}

/** the most recent day before `date` this lift was done */
export function lastTime(data: AppData, move: string, date: string): Entry | null {
  const h = history(data, move).filter((e) => e.date < date)
  return h.length ? h[h.length - 1] : null
}

/** weight steps the + and − buttons use */
export const STEP_KG = 2.5

/**
 * Progressive overload, as the plan's rule says: when every set last time reached the top of the range,
 * add weight and start again at the bottom; otherwise keep the weight and beat the reps.
 */
export function suggest(e: Exercise, last: Entry | null): { sets: { w: number | null; r: number | null }[]; tip: string } {
  const n = e.sets
  const range = targetRange(e.scheme)
  if (!last || !last.sets.length) {
    const r = range ? range.min : null
    const own = e.unit === 'sec' || e.body
    return { sets: Array.from({ length: n }, () => ({ w: null, r })), tip: range && own ? `First time: aim for ${range.min}–${range.max}${e.unit === 'sec' ? ' seconds' : ' reps'} with clean form.` : range ? `First time: pick a weight you can do ${range.min}–${range.max} times with clean form.` : 'First time: log what you do.' }
  }
  const lastSets = last.sets
  const top = range?.max ?? Math.max(...lastSets.map((s) => s.r ?? 0))
  const allTop = lastSets.every((s) => (s.r ?? 0) >= top)
  const weighted = lastSets.some((s) => (s.w ?? 0) > 0)
  const sets = Array.from({ length: n }, (_, i) => {
    const prev = lastSets[Math.min(i, lastSets.length - 1)]
    const w = prev.w ?? null
    const r = prev.r ?? null
    if (allTop && weighted) return { w: (w ?? 0) + STEP_KG, r: range?.min ?? r }
    if (allTop) return { w, r: r === null ? null : r + (e.unit === 'sec' ? 5 : 1) }
    return { w, r: r === null ? null : Math.min(r + (e.unit === 'sec' ? 5 : 1), top) }
  })
  const unit = e.unit === 'sec' ? ' s' : ''
  const tip =
    allTop && weighted
      ? `You hit ${top}${unit} on every set. Add ${STEP_KG} kg today.`
      : allTop
        ? `You hit the top of the range on every set. Go for a little more today${e.body && e.unit !== 'sec' ? ', or make it harder' : ''}.`
        : `Same weight, try one more rep${e.unit === 'sec' ? ' (or 5 more seconds)' : ''} than last time.`
  return { sets, tip }
}

type Ghost = { w: number | null; r: number | null }

/**
 * The faint numbers each set shows before it's filled in. A weight entered on an earlier set carries down
 * to the sets after it (most people keep the weight for every set); reps come from the overload
 * suggestion, or from the set before when there is none.
 */
export function ghostsFor(sets: Pick<SetLog, 'w' | 'r'>[], plan: Ghost[]): Ghost[] {
  let w: number | null = null
  let r: number | null = null
  return sets.map((s, i) => {
    const p = plan[Math.min(i, plan.length - 1)] ?? { w: null, r: null }
    const ghost = { w: w ?? p.w, r: p.r ?? r }
    if (s.w != null) w = s.w
    if (s.r != null) r = s.r
    return ghost
  })
}

/** where the + button starts from on an empty weight: an empty barbell, a light dumbbell, or a machine's first plate */
export function startWeight(anim: string): number {
  const own = MOVES[anim]?.start
  if (own) return own
  if (['incline_press', 'flat_press', 'ohp', 'deadlift', 'smith_squat', 'tbar_row', 'hip_thrust'].includes(anim)) return 20
  if (['lateral_raise', 'hammer_curl', 'hammer_curl_single', 'incline_curl', 'oh_triceps_ext', 'pec_fly'].includes(anim)) return 5
  if (['leg_press_mid', 'leg_press_high'].includes(anim)) return 40
  return 10
}

/** body weight change over the last `days`, in kg (negative means lost); change is null until there are two weigh-ins to compare */
export function weightTrend(data: AppData, days = 28, today = isoDay()): { now: number; change: number | null } | null {
  const w = data.weights
  if (!w.length) return null
  const last = w[w.length - 1]
  const from = addDays(today, -days)
  const base = w.find((x) => x.date >= from) ?? w[0]
  if (base.date === last.date) return { now: last.kg, change: null }
  return { now: last.kg, change: Math.round((last.kg - base.kg) * 10) / 10 }
}
