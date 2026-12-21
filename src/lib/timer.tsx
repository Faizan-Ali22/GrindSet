// The rest timer. It counts to a fixed end time (not by ticking down), so it stays right
// when the phone locks or the tab sleeps, and it survives a reload.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { beep, buzz } from './feedback'

interface Rest {
  endAt: number
  total: number
  label: string
}
interface TimerCtx {
  rest: Rest | null
  /** seconds left, updated about 4 times a second while running */
  left: number
  start: (sec: number, label: string) => void
  add: (sec: number) => void
  stop: () => void
}

const KEY = 'grindset:rest'
const Ctx = createContext<TimerCtx | null>(null)

function read(): Rest | null {
  try {
    const r = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Rest | null
    return r && r.endAt > Date.now() ? r : null
  } catch {
    return null
  }
}

export function TimerProvider({ children, sound, haptics }: { children: ReactNode; sound: boolean; haptics: boolean }) {
  const [rest, setRest] = useState<Rest | null>(read)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    try {
      if (rest) sessionStorage.setItem(KEY, JSON.stringify(rest))
      else sessionStorage.removeItem(KEY)
    } catch {
      /* private mode */
    }
  }, [rest])

  useEffect(() => {
    if (!rest) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [rest])

  useEffect(() => {
    if (rest && now >= rest.endAt) {
      setRest(null)
      if (sound) beep('done')
      if (haptics) buzz([220, 90, 220])
    }
  }, [now, rest, sound, haptics])

  const start = useCallback((sec: number, label: string) => {
    setNow(Date.now())
    setRest({ endAt: Date.now() + sec * 1000, total: sec, label })
  }, [])
  const add = useCallback((sec: number) => setRest((r) => (r ? { ...r, endAt: r.endAt + sec * 1000, total: r.total + sec } : r)), [])
  const stop = useCallback(() => setRest(null), [])

  const value = useMemo(() => ({ rest, left: rest ? Math.max(0, (rest.endAt - now) / 1000) : 0, start, add, stop }), [rest, now, start, add, stop])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useRest(): TimerCtx {
  const c = useContext(Ctx)
  if (!c) throw new Error('useRest outside TimerProvider')
  return c
}
