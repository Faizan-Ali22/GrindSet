import { AnimatePresence, m } from 'framer-motion'
import { Plus, X } from 'lucide-react'
import { useRest, useRestLeft } from '../lib/timer'
import { clock } from '../lib/format'

/** the running rest timer, floating above the dock (and above an open exercise) */
export function RestTimer({ raised }: { raised?: boolean }) {
  const { rest, add, stop } = useRest()
  const left = useRestLeft()
  const pct = rest ? 1 - left / rest.total : 0
  return (
    <AnimatePresence>
      {rest && (
        <m.div
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 30, opacity: 0 }}
          className={'fixed inset-x-0 z-[60] px-3 ' + (raised ? 'bottom-[calc(env(safe-area-inset-bottom)+12px)]' : 'bottom-[calc(env(safe-area-inset-bottom)+76px)]')}
          role="timer"
          aria-live="off"
        >
          <div className="mx-auto flex max-w-xl items-center gap-2 overflow-hidden rounded-panel border border-volt/60 bg-volt-deep p-1.5 pl-3 shadow-[0_10px_40px_-10px_rgba(0,0,0,.9)]">
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-2">
                <span className="display text-[30px] text-volt tnum">{clock(left)}</span>
                <span className="truncate font-mono text-[12px] text-muted">REST · {rest.label}</span>
              </div>
              <div className="mt-1 h-1 rounded-full bg-line-2">
                <div className="h-full rounded-full bg-volt" style={{ width: `${pct * 100}%` }} />
              </div>
            </div>
            <button type="button" onClick={() => add(15)} className="btn flex h-11 items-center gap-1 rounded-chip border border-line-2 px-3 font-mono text-[13px] font-semibold">
              <Plus size={14} />15s
            </button>
            <button type="button" onClick={stop} aria-label="Skip rest" className="btn grid h-11 w-11 place-items-center rounded-chip border border-line-2">
              <X size={18} />
            </button>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  )
}
