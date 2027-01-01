import { useEffect, useMemo } from 'react'
import { Check, ChevronRight, Play } from 'lucide-react'
import { DAYS, FINISHER, WARMUP } from '../data/plan'
import type { Day, Exercise } from '../lib/types'
import { setsOf, useData } from '../lib/store'
import { active, slotDone } from '../lib/swaps'
import { dayById, dayFor, minSets, required } from '../lib/schedule'
import { isCleared, lastTime, records, sessionXp } from '../lib/progress'
import { warmDemos } from '../lib/warm'
import { shortDate } from '../lib/dates'
import { setText } from '../lib/format'
import { Blocks, Panel, cx } from '../components/ui'

export type ItemState = 'done' | 'partial' | 'none'

/**
 * What the Up next card points at: an exercise you've started but not finished first; otherwise the
 * first one not done, skipping the warm-up once lifting has begun (it was done, just not ticked).
 * -1 when everything is done.
 */
export function pickNext(list: Exercise[], state: (e: Exercise) => ItemState): number {
  const partial = list.findIndex((e) => state(e) === 'partial')
  if (partial >= 0) return partial
  const lifting = list.some((e) => !e.id.startsWith('daily_') && state(e) !== 'none')
  return list.findIndex((e) => state(e) !== 'done' && !(lifting && e.id === WARMUP.id))
}

/** the order the day is done in: warm-up, the plan's exercises, finisher (rest days are just the walk) */
export function dayList(day: Day): Exercise[] {
  return day.id === 'rest' ? day.exercises : [WARMUP, ...day.exercises, FINISHER]
}

export function Today({ date, onOpen }: { date: string; onOpen: (list: Exercise[], i: number) => void }) {
  const store = useData()
  const { data } = store
  const session = data.sessions[date]
  const scheduled = dayFor(date, store.data.settings.startDay)
  const day = session ? dayById(session.day) : scheduled
  const list = dayList(day)
  const req = required(day)
  const isDone = (e: Exercise) =>
    e.id === WARMUP.id ? !!session?.warmup : e.id === FINISHER.id ? !!session?.finisher : slotDone(session, e.id).length >= minSets(e)
  const cleared = session ? isCleared(session) : false
  const xpToday = useMemo(() => (session ? sessionXp(session, records(data).get(date)?.size ?? 0) : 0), [session, data, date])
  const reqDone = req.filter(isDone).length
  const setsDone = day.exercises.reduce((n, e) => n + slotDone(session, e.id).length, 0)
  const setsPlanned = day.exercises.reduce((n, e) => n + (e.optional ? 0 : e.sets), 0)
  const next = pickNext(list, (e) => (isDone(e) ? 'done' : slotDone(session, e.id).length > 0 ? 'partial' : 'none'))
  // what each place in the day is done with today: the plan's exercise or the stand-in picked for it
  const doing = list.map((e) => active(e, session, data.settings))
  const nextLast = next >= 0 && !list[next].id.startsWith('daily_') ? lastTime(data, doing[next].anim, date) : null

  const stage = data.settings.stage
  const first = Math.max(0, next)
  const demos = [...doing.slice(first), ...doing.slice(0, first)].map((e) => e.anim).join(' ')
  useEffect(() => warmDemos(demos.split(' '), stage), [demos, stage])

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
              'h-10 shrink-0 rounded-chip border px-3.5 font-mono text-[12px] font-semibold uppercase tracking-[0.06em]',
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
        <div className="mt-2 flex items-baseline gap-3">
          <p className="display text-[40px] tnum">
            {reqDone}
            <span className="text-faint">/{req.length}</span>
          </p>
          <p className="text-[13px] text-muted">{day.id === 'rest' ? 'walk logged' : `exercises · ${setsDone}/${setsPlanned} sets`}</p>
        </div>
        <Blocks value={reqDone} total={req.length} className="mt-2" />
        {cleared ? (
          <p className="cleared mt-4 flex items-center gap-2 rounded-control border border-volt/60 px-3 py-2.5 font-mono text-[13px] font-semibold text-volt">
            <Check size={16} strokeWidth={3} /> QUEST CLEARED · +{day.id === 'rest' ? 40 : 100} XP BONUS
          </p>
        ) : (
          next >= 0 && (
            <button
              type="button"
              onClick={() => onOpen(list, next)}
              className="mt-4 flex w-full items-center gap-3 rounded-control bg-volt p-3 text-left text-bg transition active:scale-[0.99]"
            >
              <span className="min-w-0 flex-1">
                <span className="block font-mono text-[11px] font-semibold tracking-[0.12em] opacity-70">{reqDone === 0 && !session ? 'START WITH' : 'UP NEXT'}</span>
                <span className="display block text-[24px]">{doing[next].name}</span>
                <span className="block font-mono text-[12px] opacity-75">
                  {doing[next].scheme}
                  {nextLast && ` · last ${setText(nextLast.sets[0], doing[next])}`}
                </span>
              </span>
              <Play size={22} className="shrink-0" fill="currentColor" />
            </button>
          )
        )}
      </Panel>

      <ol className="space-y-2">
        {list.map((slot, i) => {
          const e = doing[i]
          const done = isDone(slot)
          const setsIn = slotDone(session, slot.id).length
          const setsOut = setsIn + setsOf(session, e.id).filter((s) => !s.done).length
          const last = slot.id.startsWith('daily_') ? null : lastTime(data, e.anim, date)
          const bookend = slot.id === WARMUP.id || slot.id === FINISHER.id
          return (
            <li key={slot.id}>
              <button
                type="button"
                onClick={() => onOpen(list, i)}
                className={cx('hud flex w-full items-center gap-3 p-3 text-left transition active:scale-[0.99]', done && 'border-volt/40', i === next && !done && 'border-ink/40')}
              >
                <span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-chip font-mono text-[14px] font-bold', done ? 'bg-volt text-bg' : 'border border-line-2 text-muted')}>
                  {done ? <Check size={18} strokeWidth={3} /> : bookend ? (slot.id === WARMUP.id ? 'W' : 'F') : String(list[0] === WARMUP ? i : i + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className={cx('truncate text-[16px] font-semibold', done ? 'text-muted' : 'text-ink')}>{e.name}</span>
                    {e.optional && <span className="shrink-0 rounded-chip border border-line-2 px-1.5 font-mono text-[10px] text-muted">OPT</span>}
                  </span>
                  <span className="mt-0.5 block font-mono text-[12px] text-muted">
                    {e.scheme} · rest {e.rest}
                    {last && ` · last ${setText(last.sets[0], e)}`}
                  </span>
                  {e !== slot && <span className="mt-0.5 block text-[12px] text-volt">Instead of {slot.name.replace(/^(Warm-Up|Finisher): /, '')}</span>}
                  {!bookend && e.unit !== 'steps' && e.unit !== 'min' && (
                    <span className="mt-2 flex items-center gap-2">
                      <Blocks value={setsIn} total={setsOut} className="max-w-32 flex-1" />
                      <span className="font-mono text-[11px] text-muted tnum">
                        {setsIn}/{setsOut}
                      </span>
                    </span>
                  )}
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
