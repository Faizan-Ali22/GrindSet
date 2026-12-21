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
  start: (sec: number, label: string) => void
  add: (sec: number) => void
  stop: () => void
}

const KEY = 'grindset:rest'
const Ctx = createContext<TimerCtx | null>(null)
/** seconds left, in its own context: it changes 4 times a second, and only the timer bar needs it */
const LeftCtx = createContext(0)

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

  const value = useMemo(() => ({ rest, start, add, stop }), [rest, start, add, stop])
  const left = rest ? Math.max(0, (rest.endAt - now) / 1000) : 0
  return (
    <Ctx.Provider value={value}>
      <LeftCtx.Provider value={left}>{children}</LeftCtx.Provider>
    </Ctx.Provider>
  )
}

export function useRest(): TimerCtx {
  const c = useContext(Ctx)
  if (!c) throw new Error('useRest outside TimerProvider')
  return c
}

/** seconds left on the rest timer; only the timer bar should use this, as it updates 4 times a second */
export function useRestLeft(): number {
  return useContext(LeftCtx)
}
