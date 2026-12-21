import { useEffect } from 'react'
import { m } from 'framer-motion'
import { tierOf } from '../lib/progress'

/** shown for a moment when a logged set pushes the level up */
export function LevelUp({ level, onDone }: { level: number; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2600)
    return () => clearTimeout(t)
  }, [onDone])
  return (
    <m.button
      type="button"
      onClick={onDone}
      className="fixed inset-0 z-[70] grid place-items-center bg-bg/80 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      aria-label={`Level ${level}. Tap to close`}
    >
      <m.div initial={{ scale: 0.7, rotate: -4 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }} className="hud hud-ticks px-10 py-8 text-center">
        <p className="label text-volt">Level up</p>
        <p className="display mt-2 text-[96px] leading-none text-volt tnum">{level}</p>
        <p className="mt-2 font-mono text-[14px] tracking-[0.2em] text-ink">{tierOf(level).toUpperCase()}</p>
      </m.div>
    </m.button>
  )
}
