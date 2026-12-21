import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { AnimatePresence, m } from 'framer-motion'

interface Toast {
  id: number
  text: string
  tone: 'ok' | 'bad' | 'xp'
}
const Ctx = createContext<(text: string, tone?: Toast['tone']) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<Toast[]>([])
  const push = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = Date.now() + Math.random()
    setList((l) => [...l.slice(-2), { id, text, tone }])
    setTimeout(() => setList((l) => l.filter((t) => t.id !== id)), tone === 'bad' ? 5000 : 2200)
  }, [])
  return (
    <Ctx.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[calc(env(safe-area-inset-top)+64px)] z-50 flex flex-col items-center gap-2 px-4">
        <AnimatePresence>
          {list.map((t) => (
            <m.div
              key={t.id}
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              className={
                'max-w-sm rounded-[5px] border px-3.5 py-2.5 font-mono text-[13px] font-semibold shadow-lg ' +
                (t.tone === 'bad' ? 'border-bad/60 bg-[#2a1416] text-[#ffd2d2]' : t.tone === 'xp' ? 'border-volt/70 bg-[#1b2209] text-volt' : 'border-line-2 bg-panel-2 text-ink')
              }
            >
              {t.text}
            </m.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}

export const useToast = () => useContext(Ctx)
