import { useState } from 'react'
import { ChevronDown, Dumbbell } from 'lucide-react'
import { DAYS } from '../data/plan'
import { PLAN_FACTS, RULES } from '../data/rules'
import { useData } from '../lib/store'
import { weekStatus, type DayStatus } from '../lib/progress'
import { isoDay, parseDay } from '../lib/dates'
import { dayFor, weekdaysOf } from '../lib/schedule'
import { active } from '../lib/swaps'
import { Btn, Panel, cx } from '../components/ui'

const STATUS: Record<DayStatus, { text: string; cls: string }> = {
  cleared: { text: 'Cleared', cls: 'bg-volt text-bg' },
  partial: { text: 'Started', cls: 'border border-volt/60 text-volt' },
  missed: { text: 'Missed', cls: 'border border-line-2 text-faint' },
  today: { text: 'Today', cls: 'border border-ink text-ink' },
  upcoming: { text: 'Next', cls: 'border border-line text-muted' },
  rest: { text: 'Rest', cls: 'border border-line text-faint' },
}

export function Week({ onTrain }: { onTrain: () => void }) {
  const store = useData()
  const today = isoDay()
  const week = weekStatus(store.data, today)
  const [open, setOpen] = useState<string | null>(dayFor(today, store.data.settings.startDay).id)

  return (
    <div className="space-y-4">
      <div>
        <p className="label">This week</p>
        <h1 className="display mt-1 text-[44px]">The split</h1>
        <p className="mt-1 text-[15px] text-muted">
          {PLAN_FACTS.perMuscle} · {PLAN_FACTS.length}
        </p>
      </div>

      <div className="grid grid-cols-7 gap-1.5" aria-label="This week">
        {week.map((d) => (
          <div key={d.date} className={cx('flex flex-col items-center gap-1 rounded-chip py-2', STATUS[d.status].cls)} title={STATUS[d.status].text}>
            <span className="font-mono text-[11px] font-semibold">{parseDay(d.date).toLocaleDateString('en-GB', { weekday: 'narrow' })}</span>
            <span className="text-[11px] leading-none">{d.label}</span>
          </div>
        ))}
      </div>

      <ul className="space-y-2">
        {DAYS.map((d) => {
          const isOpen = open === d.id
          const days = weekdaysOf(d.id, store.data.settings.startDay).map((w) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][w]).join(' & ')
          return (
            <li key={d.id} className="hud overflow-hidden">
              <button type="button" onClick={() => setOpen(isOpen ? null : d.id)} aria-expanded={isOpen} className="flex min-h-16 w-full items-center gap-3 px-3 text-left">
                <span className="w-16 shrink-0 font-mono text-[12px] text-muted">{days}</span>
                <span className="min-w-0 flex-1">
                  <span className="display block text-[22px]">{d.title}</span>
                  <span className="block truncate text-[13px] text-muted">{d.focus}</span>
                </span>
                <ChevronDown size={18} className={cx('text-faint transition', isOpen && 'rotate-180')} />
              </button>
              {isOpen && (
                <div className="border-t border-line px-3 pt-2 pb-3">
                  <ol className="divide-y divide-line">
                    {d.exercises.map((slot) => {
                      // the week shows swaps kept for every week; one picked for a single day shows on Today only
                      const e = active(slot, undefined, store.data.settings)
                      return (
                        <li key={slot.id} className="flex items-baseline gap-3 py-2">
                          <span className="min-w-0 flex-1 text-[14px] text-ink">
                            {e.name}
                            {e.badge && <span className="ml-2 font-mono text-[10px] text-ember uppercase">{e.badge}</span>}
                            {e !== slot && <span className="mt-0.5 block text-[12px] text-volt">Instead of {slot.name}</span>}
                          </span>
                          <span className="shrink-0 font-mono text-[12px] text-muted">{e.scheme}</span>
                        </li>
                      )
                    })}
                  </ol>
                  <Btn
                    tone="volt"
                    className="mt-2 w-full"
                    onClick={() => {
                      store.pickDay(today, d.id)
                      onTrain()
                    }}
                  >
                    <Dumbbell size={15} /> Train {d.label} today
                  </Btn>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      <Panel className="p-4">
        <h2 className="label mb-3">Every session</h2>
        <ol className="space-y-3">
          {RULES.map((r, i) => (
            <li key={r.title} className="flex gap-3">
              <span className="font-mono text-[13px] font-semibold text-volt">{String(i + 1).padStart(2, '0')}</span>
              <span className="text-[14px] leading-snug">
                <span className="font-semibold text-ink">{r.title}. </span>
                <span className="text-muted">{r.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  )
}
