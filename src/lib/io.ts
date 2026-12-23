import { isStyle, isTheme } from './themes'
// Checking data that comes from outside the app's own code: what's in localStorage and backup files.
// Anything that doesn't fit the model is dropped, so a bad file can never break the app.
import type { AppData, DayId, Session, SetLog, Settings, WeighIn } from './types'
import { defaultSettings, emptyData } from './defaults'
import { cleanSwaps } from './swaps'

const DAY_IDS: DayId[] = ['day1', 'day2', 'day3', 'day4', 'day5', 'rest']
const DATE = /^\d{4}-\d{2}-\d{2}$/
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const num = (v: unknown, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v * 100) / 100 : null

function set(v: unknown): SetLog | null {
  if (!isObj(v)) return null
  return { w: num(v.w, 1000), r: num(v.r, 100000), done: v.done === true }
}

function session(date: string, v: unknown): Session | null {
  if (!DATE.test(date) || !isObj(v)) return null
  const day = DAY_IDS.includes(v.day as DayId) ? (v.day as DayId) : null
  if (!day) return null
  const sets: Record<string, SetLog[]> = {}
  if (isObj(v.sets)) {
    for (const [id, list] of Object.entries(v.sets)) {
      if (!/^[\w-]{1,60}$/.test(id) || !Array.isArray(list)) continue
      sets[id] = list.slice(0, 12).map(set).filter((s): s is SetLog => s !== null)
    }
  }
  const swaps = cleanSwaps(v.swaps, 'session')
  return { date, day, sets, warmup: v.warmup === true, finisher: v.finisher === true, ...(Object.keys(swaps).length ? { swaps } : {}) }
}

function settings(v: unknown): Settings {
  const d = defaultSettings()
  if (!isObj(v)) return d
  return {
    weakerSide: v.weakerSide === 'left' || v.weakerSide === 'right' ? v.weakerSide : null,
    sound: typeof v.sound === 'boolean' ? v.sound : d.sound,
    haptics: typeof v.haptics === 'boolean' ? v.haptics : d.haptics,
    keepAwake: typeof v.keepAwake === 'boolean' ? v.keepAwake : d.keepAwake,
    stage: v.stage === 'low' || v.stage === 'off' ? v.stage : 'auto',
    theme: isTheme(v.theme) ? v.theme : d.theme,
    style: isStyle(v.style) ? v.style : d.style,
    startDay: Number.isInteger(v.startDay) && (v.startDay as number) >= 0 && (v.startDay as number) <= 6 ? (v.startDay as number) : d.startDay,
    lastBackup: typeof v.lastBackup === 'string' && DATE.test(v.lastBackup) ? v.lastBackup : null,
    swaps: cleanSwaps(v.swaps, 'settings'),
  }
}

function weights(v: unknown): WeighIn[] {
  if (!Array.isArray(v)) return []
  const byDate = new Map<string, number>()
  for (const w of v) {
    if (!isObj(w) || typeof w.date !== 'string' || !DATE.test(w.date)) continue
    const kg = num(w.kg, 500)
    if (kg && kg >= 20) byDate.set(w.date, kg)
  }
  return [...byDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, kg]) => ({ date, kg }))
}

/** turns anything into valid AppData, keeping every part that checks out */
export function validate(raw: unknown): AppData {
  if (!isObj(raw) || raw.v !== 1) return emptyData()
  const sessions: Record<string, Session> = {}
  if (isObj(raw.sessions)) {
    for (const [date, s] of Object.entries(raw.sessions)) {
      const ok = session(date, s)
      if (ok) sessions[date] = ok
    }
  }
  return { v: 1, sessions, weights: weights(raw.weights), settings: settings(raw.settings) }
}

/** the backup file's text */
export const exportJson = (data: AppData) => JSON.stringify({ app: 'GrindSet', ...data }, null, 2)

/** reads a backup file; throws a plain-language error when it isn't one */
export function importJson(text: string): AppData {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error("That file isn't a GrindSet backup.")
  }
  if (!isObj(raw) || raw.app !== 'GrindSet' || raw.v !== 1) throw new Error("That file isn't a GrindSet backup.")
  return validate(raw)
}
