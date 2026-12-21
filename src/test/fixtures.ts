// Made-up training data for tests. Never put real body or workout data here: this repository is public.
import type { AppData, Session, SetLog } from '../lib/types'
import { emptyData } from '../lib/defaults'

export const set = (w: number | null, r: number | null, done = true): SetLog => ({ w, r, done })

export function session(date: string, day: Session['day'], sets: Session['sets'] = {}, extra: Partial<Session> = {}): Session {
  return { date, day, sets, warmup: false, finisher: false, ...extra }
}

export function data(...sessions: Session[]): AppData {
  const d = emptyData()
  for (const s of sessions) d.sessions[s.date] = s
  return d
}

/** every required Push exercise with its minimum sets done (2026-12-21 is a Monday) */
export const fullPush = (date = '2026-12-21') =>
  session(date, 'day1', {
    d1_1: [set(40, 10), set(40, 10), set(40, 9)],
    d1_2: [set(50, 10), set(50, 9), set(50, 8)],
    d1_3: [set(30, 8), set(30, 8), set(30, 7)],
    d1_4: [set(6, 15), set(6, 14), set(6, 12)],
    d1_6: [set(20, 12), set(20, 12), set(20, 10)],
    d1_7: [set(12, 12), set(12, 10)],
  })
