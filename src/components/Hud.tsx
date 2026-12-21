import { Flame } from 'lucide-react'
import { m } from 'framer-motion'
import { levelOf, tierOf } from '../lib/progress'

/** the bar at the top of every screen: level, XP to the next level, and the training streak */
export function Hud({ xp, streak }: { xp: number; streak: number }) {
  const { level, into, span } = levelOf(xp)
  const pct = Math.min(100, (into / span) * 100)
  return (
    <header className="bar bar-top sticky top-0 z-30 border-b border-line bg-bg/90 px-4 pt-[calc(env(safe-area-inset-top)+10px)] pb-3 backdrop-blur-md">
      <div className="mx-auto flex max-w-xl items-center gap-3">
        <div className="flex h-11 min-w-11 flex-col items-center justify-center rounded-control border border-volt/60 bg-volt/10 px-1.5" aria-label={`Level ${level}`}>
          <span className="font-mono text-[9px] leading-none tracking-[0.14em] text-volt">LV</span>
          <span className="display text-[22px] leading-none text-volt tnum">{level}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="display truncate text-[19px] tracking-[0.02em]">
              Grind<span className="text-volt">Set</span>
              <span className="ml-2 font-mono text-[11px] font-medium tracking-[0.12em] text-muted normal-case">{tierOf(level).toUpperCase()}</span>
            </span>
            <span className="font-mono text-[12px] text-muted tnum">
              {into}/{span} XP
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-bar bg-line-2" role="progressbar" aria-label="XP to next level" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
            <m.div className="stripes h-full bg-volt" initial={false} animate={{ width: `${pct}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
          </div>
        </div>
        <div className="flex h-11 items-center gap-1 rounded-control border border-line bg-panel px-2.5" aria-label={`${streak} training ${streak === 1 ? 'day' : 'days'} in a row`}>
          <Flame size={16} className={streak ? 'text-ember' : 'text-faint'} />
          <span className="font-mono text-[15px] font-semibold tnum">{streak}</span>
        </div>
      </div>
    </header>
  )
}
