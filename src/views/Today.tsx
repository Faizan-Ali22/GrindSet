import { useMemo } from 'react'
import { Check, ChevronRight, Play } from 'lucide-react'
import { DAYS, FINISHER, WARMUP } from '../data/plan'
import type { Day, Exercise } from '../lib/types'
import { setsOf, useData } from '../lib/store'
import { dayById, dayFor, minSets, required } from '../lib/schedule'
import { doneSets, isCleared, lastTime, records, sessionXp } from '../lib/progress'
import { shortDate } from '../lib/dates'
import { setText } from '../lib/format'
import { Blocks, Btn, Panel, cx } from '../components/ui'

/** the order the day is done in: warm-up, the plan's exercises, finisher (rest days are just the walk) */
export function dayList(day: Day): Exercise[] {
  return day.id === 'rest' ? day.exercises : [WARMUP, ...day.exercises, FINISHER]
}

export function Today({ date, onOpen }: { date: string; onOpen: (list: Exercise[], i: number) => void }) {
  const store = useData()
  const { data } = store
  const session = data.sessions[date]
  const scheduled = dayFor(date)
  const day = session ? dayById(session.day) : scheduled
  const list = dayList(day)
  const req = required(day)
  const isDone = (e: Exercise) =>
    e.id === WARMUP.id ? !!session?.warmup : e.id === FINISHER.id ? !!session?.finisher : doneSets(setsOf(session, e.id)).length >= minSets(e)
  const cleared = session ? isCleared(session) : false
  const xpToday = useMemo(() => (session ? sessionXp(session, records(data).get(date)?.size ?? 0) : 0), [session, data, date])
  const reqDone = req.filter(isDone).length
  const setsDone = day.exercises.reduce((n, e) => n + doneSets(setsOf(session, e.id)).length, 0)
  const setsPlanned = day.exercises.reduce((n, e) => n + (e.optional ? 0 : e.sets), 0)
  const next = list.findIndex((e) => !isDone(e))

  return (
    <div className="space-y-4">
      <div>
        <p className="label">{shortDate(date)}{day.id !== scheduled.id && ` · planned: ${scheduled.label}`}</p>
        <h1 className="display mt-1 text-[44px]">
          {day.id === 'rest' ? 'Rest day' : `${day.label} day`}
        </h1>
        <p className="mt-1 text-[15px] text-muted">{day.focus}</p>
      </div>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="radiogroup" aria-label="Which workout today">
        {DAYS.map((d) => (
          <button
            key={d.id}
            type="button"
            role="radio"
            aria-checked={d.id === day.id}
            onClick={() => store.pickDay(date, d.id)}
            className={cx(
              'h-10 shrink-0 rounded-[4px] border px-3.5 font-mono text-[12px] font-semibold uppercase tracking-[0.06em]',
              d.id === day.id ? 'border-volt bg-volt text-bg' : 'border-line text-muted',
            )}
          >
            {d.label}
            {d.id === scheduled.id && d.id !== day.id && ' ·'}
          </button>
        ))}
      </div>

      <Panel ticks className="p-4">
        <div className="flex items-center justify-between">
          <span className="label text-volt">Daily quest</span>
          <span className="font-mono text-[13px] text-volt tnum">+{xpToday} XP today</span>
        </div>
        <div className="mt-3 flex items-end justify-between gap-3">
          <div>
            <p className="display text-[40px] tnum">
              {reqDone}
              <span className="text-faint">/{req.length}</span>
            </p>
            <p className="text-[13px] text-muted">{day.id === 'rest' ? 'walk logged' : `exercises · ${setsDone}/${setsPlanned} sets`}</p>
          </div>
          {cleared ? (
            <span className="flex items-center gap-1.5 rounded-[4px] bg-volt px-3 py-2 font-mono text-[13px] font-bold text-bg">
              <Check size={16} strokeWidth={3} /> CLEARED
            </span>
          ) : (
            next >= 0 && (
              <Btn tone="volt" onClick={() => onOpen(list, next)}>
                <Play size={15} /> {next === 0 && !session ? 'Start' : 'Continue'}
              </Btn>
            )
          )}
        </div>
        <Blocks value={reqDone} total={req.length} className="mt-3" />
      </Panel>

      <ol className="space-y-2">
        {list.map((e, i) => {
          const done = isDone(e)
          const sets = setsOf(session, e.id)
          const last = e.id.startsWith('daily_') ? null : lastTime(data, e.anim, date)
          const bookend = e.id === WARMUP.id || e.id === FINISHER.id
          return (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => onOpen(list, i)}
                className={cx('hud flex w-full items-center gap-3 p-3 text-left transition active:scale-[0.99]', done && 'border-volt/50', i === next && !done && 'border-line-2')}
              >
                <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-[4px] font-mono text-[14px] font-bold', done ? 'bg-volt text-bg' : 'border border-line-2 text-muted')}>
                  {done ? <Check size={18} strokeWidth={3} /> : bookend ? (e.id === WARMUP.id ? 'W' : 'F') : String(list[0] === WARMUP ? i : i + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className={cx('truncate text-[16px] font-semibold', done ? 'text-muted' : 'text-ink')}>{e.name}</span>
                    {e.optional && <span className="shrink-0 rounded-[3px] border border-line-2 px-1.5 font-mono text-[10px] text-muted">OPT</span>}
                  </span>
                  <span className="mt-0.5 block font-mono text-[12px] text-muted">
                    {e.scheme} · rest {e.rest}
                    {last && ` · last ${setText(last.sets[0], e)}`}
                  </span>
                  {!bookend && e.unit !== 'steps' && <Blocks value={doneSets(sets).length} total={sets.length} className="mt-2 max-w-40" />}
                </span>
                <ChevronRight size={18} className="shrink-0 text-faint" />
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
