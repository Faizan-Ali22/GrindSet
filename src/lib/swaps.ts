// Swapping an exercise for an alternative. The plan's exercise is the "slot": it keeps its place in the day and its
// number of sets. Each stand-in logs under its own id ("d1_1__smith_incline_press"), so its weights, records and
// suggestions never mix with the original's, and sets from either count toward finishing the slot.
import { ALTERNATIVES, FAT_LOSS, type Alt } from '../data/alternatives'
import { MOVES, type Move } from '../data/moves'
import type { Exercise, Session, SetLog, Settings, Unit } from './types'
import { EXERCISES } from './schedule'

const SEP = '__'
/** in session.swaps: do the plan's own exercise today even though a swap is set for every week */
export const PLAN = 'plan'

/** the plan's own lifts can stand in for each other too, by their `anim` */
const PLAN_LIFTS: Record<string, Exercise> = {}
for (const e of Object.values(EXERCISES)) if (!e.id.startsWith('daily_') && e.unit !== 'steps') PLAN_LIFTS[e.anim] ??= e

const own = <T,>(o: Record<string, T>, k: string): T | undefined => (Object.hasOwn(o, k) ? o[k] : undefined)
const moveOf = (key: string): Move | undefined => own(MOVES, key)
const known = (key: string) => !!moveOf(key) || !!own(PLAN_LIFTS, key)

export const altsFor = (slot: Exercise): Alt[] => own(ALTERNATIVES, slot.anim) ?? []
export const isAltFor = (slot: Exercise, key: string) => altsFor(slot).some((a) => a.key === key)

/** "3 × 8–12" with other reps, keeping the plan's number of sets */
const withReps = (scheme: string, reps: string | undefined, each: string) => {
  const [sets, own_] = scheme.split(' × ')
  if (own_ === undefined) return reps ?? scheme
  const r = (reps ?? own_).replace(/ \/ (arm|leg)$/, '')
  return `${sets} × ${r}${each}`
}

/** the exercise as it's done in this slot: the plan's sets and rest, with the stand-in's name, cues and demo */
function build(slot: Exercise, key: string): Exercise | null {
  const m = moveOf(key)
  const p = own(PLAN_LIFTS, key)
  if (!m && !p) return null
  const reps = altsFor(slot).find((a) => a.key === key)?.reps
  const side: 'arm' | 'leg' | undefined = m ? m.unilateral : p!.unilateral ? 'arm' : undefined
  const unit: Unit | undefined = m ? m.unit : p!.unit
  return {
    id: slot.id + SEP + key,
    slot: slot.id,
    name: m?.name ?? p!.name,
    scheme: withReps(slot.scheme, reps, side ? ` / ${side}` : ''),
    sets: slot.sets,
    rest: slot.unit === 'steps' ? 'None' : slot.rest,
    restSec: slot.restSec,
    anim: key,
    view: m ? (m.view ?? 'side') : p!.view,
    muscle: m?.muscle ?? p!.muscle,
    badge: side ? 'Weaker Side First' : undefined,
    optional: slot.optional,
    unilateral: !!side || undefined,
    unit,
    body: m?.body,
    cues: m?.cues ?? p!.cues,
  }
}

const cache = new Map<string, Exercise | null>()

/** any exercise by the id its sets are logged under: one of the plan's, or a stand-in */
export function exerciseById(id: string): Exercise | undefined {
  const plan = own(EXERCISES, id)
  if (plan) return plan
  if (!cache.has(id)) {
    const at = id.indexOf(SEP)
    const slot = at > 0 ? own(EXERCISES, id.slice(0, at)) : undefined
    cache.set(id, slot ? build(slot, id.slice(at + SEP.length)) : null)
  }
  return cache.get(id) ?? undefined
}

export const swapped = (slot: Exercise, key: string): Exercise => exerciseById(slot.id + SEP + key) ?? slot

/** which stand-in is chosen for a slot: today's choice first, then the one kept for every week; null is the plan's own */
export function chosen(slot: Exercise, session: Session | undefined, settings: Settings): string | null {
  const today = session?.swaps?.[slot.id]
  if (today === PLAN) return null
  if (today && isAltFor(slot, today)) return today
  const always = settings.swaps[slot.anim]
  return always && isAltFor(slot, always) ? always : null
}

/** the exercise to do in a slot today */
export function active(slot: Exercise, session: Session | undefined, settings: Settings): Exercise {
  const key = chosen(slot, session, settings)
  return key ? swapped(slot, key) : slot
}

/** the slot an exercise id belongs to: itself for the plan's own */
export const slotOf = (id: string) => (id.includes(SEP) ? id.slice(0, id.indexOf(SEP)) : id)

/** every ticked set in a slot, whichever version it was done with */
export const slotDone = (session: Session | undefined, slotId: string): SetLog[] =>
  Object.entries(session?.sets ?? {}).flatMap(([id, l]) => (slotOf(id) === slotId ? l.filter((s) => s.done) : []))

/** the fat-loss line for a swap */
export const fatLossOf = (a: Alt) => a.fatLoss ?? FAT_LOSS[moveOf(a.key)?.size ?? (PLAN_ISOLATION.has(a.key) ? 'small' : 'big')]
const PLAN_ISOLATION = new Set(['lateral_raise', 'pec_fly', 'triceps_pushdown', 'oh_triceps_ext', 'face_pull', 'incline_curl', 'hammer_curl', 'hammer_curl_single', 'leg_extension', 'hamstring_curl', 'calf_raise', 'lying_leg_raise', 'plank'])

/** what you need and how you do it, for the picker */
export const gearOf = (key: string): string => {
  const m = moveOf(key)
  return m ? `${m.gear} · ${m.stance}` : (PLAN_GEAR[key] ?? '')
}
const PLAN_GEAR: Record<string, string> = {
  flat_press: 'Barbell, flat bench · Lying on a flat bench',
  flat_db_press: 'Dumbbells, flat bench · Lying on a flat bench',
  lat_pulldown: 'Pulldown machine, wide bar · Seated',
  lat_pulldown_close: 'Pulldown machine, close handle · Seated',
  single_arm_row: 'One dumbbell, a bench · One knee on a bench',
}

/** keeps only choices that are real, for data read back from storage or a backup */
export function cleanSwaps(v: unknown, kind: 'session' | 'settings'): Record<string, string> {
  const out: Record<string, string> = {}
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return out
  for (const [k, key] of Object.entries(v)) {
    if (typeof key !== 'string') continue
    const place = kind === 'session' ? own(EXERCISES, k) : own(ALTERNATIVES, k)
    if (place && ((kind === 'session' && key === PLAN) || known(key))) out[k] = key
  }
  return out
}
