// The one place app data changes. Components read it with useData() and change it with the actions here;
// every change is saved to localStorage right away.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { AppData, DayId, Exercise, Session, SetLog, Settings } from './types'
import { load, save } from './storage'
import { emptyData } from './defaults'
import { dayFor } from './schedule'
import { chosen, exerciseById, PLAN, slotDone } from './swaps'

export function blankSession(date: string, day: DayId): Session {
  return { date, day, sets: {}, warmup: false, finisher: false }
}

/** the sets for an exercise in a session, padded to the plan's set count (less any already done with another version of it) */
export function setsOf(session: Session | undefined, exId: string): SetLog[] {
  const e = exerciseById(exId)
  const saved = session?.sets[exId] ?? []
  const slot = e?.slot ?? exId
  const elsewhere = slotDone(session, slot).length - saved.filter((s) => s.done).length
  const n = Math.max(saved.length, (e?.sets ?? 1) - elsewhere, 1)
  return Array.from({ length: n }, (_, i) => saved[i] ?? { w: null, r: null, done: false })
}

type Ghost = { w: number | null; r: number | null }

interface Store {
  data: AppData
  /** false after the last save failed */
  saved: boolean
  session: (date: string) => Session | undefined
  pickDay: (date: string, day: DayId) => void
  updateSet: (date: string, exId: string, i: number, patch: Partial<SetLog>) => void
  /** ticks a set; empty fields take the suggested values so one tap logs "as planned" */
  toggleSet: (date: string, exId: string, i: number, ghost?: Ghost) => boolean
  addSet: (date: string, exId: string) => void
  removeSet: (date: string, exId: string) => void
  toggleBookend: (date: string, which: 'warmup' | 'finisher') => void
  /** picks a stand-in for a plan exercise on one day (null: the plan's own); `always` keeps or drops the choice for every week */
  swap: (date: string, slot: Exercise, key: string | null, always?: boolean) => void
  setSettings: (patch: Partial<Settings>) => void
  logWeight: (date: string, kg: number) => void
  removeWeight: (date: string) => void
  replaceAll: (data: AppData) => void
  resetAll: () => void
}

const Ctx = createContext<Store | null>(null)

export function DataProvider({ children, initial }: { children: ReactNode; initial?: AppData }) {
  const [data, setData] = useState<AppData>(() => initial ?? load())
  const [saved, setSaved] = useState(true)
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    setSaved(save(data))
  }, [data])

  // another tab changed the data: take its copy
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'grindset:v1') setData(load())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const editSession = useCallback((date: string, fn: (s: Session) => Session) => {
    setData((d) => ({ ...d, sessions: { ...d.sessions, [date]: fn(d.sessions[date] ?? blankSession(date, dayFor(date, d.settings.startDay).id)) } }))
  }, [])

  const editSets = useCallback(
    (date: string, exId: string, fn: (sets: SetLog[]) => SetLog[]) =>
      editSession(date, (s) => ({ ...s, sets: { ...s.sets, [exId]: fn(setsOf(s, exId)) } })),
    [editSession],
  )

  const store = useMemo<Store>(() => {
    return {
      data,
      saved,
      session: (date) => data.sessions[date],
      pickDay: (date, day) => editSession(date, (s) => ({ ...s, day })),
      updateSet: (date, exId, i, patch) => editSets(date, exId, (sets) => sets.map((s, j) => (j === i ? { ...s, ...patch } : s))),
      toggleSet: (date, exId, i, ghost) => {
        const cur = setsOf(data.sessions[date], exId)[i]
        const next = !cur?.done
        editSets(date, exId, (sets) =>
          sets.map((s, j) =>
            j !== i ? s : next ? { w: s.w ?? ghost?.w ?? null, r: s.r ?? ghost?.r ?? null, done: true } : { ...s, done: false },
          ),
        )
        return next
      },
      addSet: (date, exId) => editSets(date, exId, (sets) => [...sets, { w: sets[sets.length - 1]?.w ?? null, r: null, done: false }].slice(0, 12)),
      removeSet: (date, exId) => editSets(date, exId, (sets) => (sets.length > 1 ? sets.slice(0, -1) : sets)),
      toggleBookend: (date, which) => editSession(date, (s) => ({ ...s, [which]: !s[which] })),
      swap: (date, slot, key, always) =>
        setData((d) => {
          const settings = { ...d.settings, swaps: { ...d.settings.swaps } }
          if (always === true && key) settings.swaps[slot.anim] = key
          if (always === false) delete settings.swaps[slot.anim]
          const s = d.sessions[date] ?? blankSession(date, dayFor(date, settings.startDay).id)
          const { swaps: old, ...bare } = s
          const swaps = { ...old }
          delete swaps[slot.id]
          // write today's choice only where it differs from what the weekly choice already gives
          if (key !== chosen(slot, undefined, settings)) swaps[slot.id] = key ?? PLAN
          const session: Session = Object.keys(swaps).length ? { ...bare, swaps } : bare
          // a day with nothing in it doesn't get an empty session
          const keep = d.sessions[date] || session.swaps
          return { ...d, sessions: keep ? { ...d.sessions, [date]: session } : d.sessions, settings }
        }),
      setSettings: (patch) => setData((d) => ({ ...d, settings: { ...d.settings, ...patch } })),
      logWeight: (date, kg) =>
        setData((d) => ({
          ...d,
          weights: [...d.weights.filter((w) => w.date !== date), { date, kg }].sort((a, b) => a.date.localeCompare(b.date)),
        })),
      removeWeight: (date) => setData((d) => ({ ...d, weights: d.weights.filter((w) => w.date !== date) })),
      replaceAll: (next) => setData(next),
      resetAll: () => setData(emptyData()),
    }
  }, [data, saved, editSession, editSets])

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useData(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('useData outside DataProvider')
  return s
}
