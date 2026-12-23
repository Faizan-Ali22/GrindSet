import { useMemo, useState } from 'react'
import { ChevronDown, Trash2 } from 'lucide-react'
import { DAYS } from '../data/plan'
import { useData } from '../lib/store'
import { history, levelFloor, levelOf, records, setScore, streak, tierOf, totalXp, TIERS, trained, weightTrend } from '../lib/progress'
import { isoDay, shortDate, weekStart } from '../lib/dates'
import { kg, setText } from '../lib/format'
import type { AppData, Exercise } from '../lib/types'
import { exerciseById } from '../lib/swaps'
import { Btn, Panel, Stepper, cx } from '../components/ui'
import { Spark } from '../components/Spark'
import { useToast } from '../lib/toasts'

/** one row per lift in the plan, using the first exercise for each movement */
const LIFTS: Exercise[] = (() => {
  const seen = new Set<string>()
  return DAYS.flatMap((d) => d.exercises).filter((e) => e.unit !== 'steps' && !seen.has(e.anim) && seen.add(e.anim))
})()

function Weight() {
  const store = useData()
  const toast = useToast()
  const today = isoDay()
  const w = store.data.weights
  const todays = w.find((x) => x.date === today)
  const [val, setVal] = useState<number | null>(todays?.kg ?? null)
  const trend = weightTrend(store.data, 28, today)
  const ghost = w.length ? w[w.length - 1].kg : null
  return (
    <Panel className="p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="label">Body weight</h2>
        {trend && trend.change !== null && (
          <span className={cx('font-mono text-[13px] font-semibold', trend.change < 0 ? 'text-volt' : trend.change > 0 ? 'text-ember' : 'text-muted')}>
            {trend.change > 0 ? '+' : ''}
            {kg(trend.change)} kg · 4 wk
          </span>
        )}
      </div>
      <p className="display mt-2 text-[40px] tnum">
        {trend ? kg(trend.now) : '—'}
        <span className="ml-1 text-[18px] text-muted">kg</span>
      </p>
      <div className="mt-2">
        <Spark values={w.slice(-30).map((x) => x.kg)} label="Body weight trend" unit=" kg" from={w.length > 1 ? shortDate(w.slice(-30)[0].date) : undefined} to={w.length > 1 ? shortDate(w[w.length - 1].date) : undefined} />
      </div>
      <div className="mt-3 flex items-center gap-2">
        <div className="flex-1">
          <Stepper label="body weight in kg" value={val} ghost={ghost} start={70} step={0.1} min={20} max={400} unit="kg" onChange={setVal} />
        </div>
        <Btn
          tone="volt"
          onClick={() => {
            const v = val ?? ghost
            if (!v) return
            store.logWeight(today, v)
            setVal(v)
            toast(`Saved ${kg(v)} kg for today`)
          }}
        >
          {todays ? 'Update' : 'Log today'}
        </Btn>
        {todays && (
          <button type="button" aria-label="Remove today's weight" className="grid h-11 w-11 place-items-center text-faint" onClick={() => (store.removeWeight(today), setVal(null))}>
            <Trash2 size={17} />
          </button>
        )}
      </div>
      <p className="mt-2 text-[12px] text-faint">Same time each morning gives the cleanest trend.</p>
    </Panel>
  )
}

/** the stand-ins that have been logged, one row each, after the plan's lifts */
function standIns(data: AppData): Exercise[] {
  const seen = new Set(LIFTS.map((e) => e.anim))
  return Object.values(data.sessions)
    .flatMap((s) => Object.keys(s.sets))
    .map(exerciseById)
    .filter((e): e is Exercise => !!e?.slot && e.unit !== 'min' && !seen.has(e.anim) && !!seen.add(e.anim))
}

export function Progress() {
  const { data } = useData()
  const [open, setOpen] = useState<string | null>(null)
  const xp = useMemo(() => totalXp(data), [data])
  const prs = useMemo(() => records(data), [data])
  const { level, into, span } = levelOf(xp)
  const tier = tierOf(level)
  const nextTier = TIERS.find((t) => t.from > level)
  const sessions = Object.values(data.sessions).filter(trained)
  const thisWeek = sessions.filter((s) => s.date >= weekStart(isoDay(), data.settings.startDay)).length
  const sets = sessions.reduce((n, s) => n + Object.values(s.sets).flat().filter((x) => x.done).length, 0)
  const prCount = [...prs.values()].reduce((n, s) => n + s.size, 0)

  return (
    <div className="space-y-4">
      <div>
        <p className="label">Progress</p>
        <h1 className="display mt-1 text-[44px]">Your numbers</h1>
      </div>

      <Panel ticks className="p-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="label text-volt">{tier}</p>
            <p className="display text-[64px] leading-none tnum">LV {level}</p>
          </div>
          <div className="text-right font-mono text-[13px] text-muted">
            <p className="tnum">{xp} XP total</p>
            <p className="tnum">{span - into} to LV {level + 1}</p>
            {nextTier && <p className="tnum text-faint">{nextTier.name} at LV {nextTier.from} ({levelFloor(nextTier.from) - xp} XP)</p>}
          </div>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-bar bg-line-2">
          <div className="stripes h-full bg-volt" style={{ width: `${(into / span) * 100}%` }} />
        </div>
        <p className="mt-2 text-[12px] text-faint">10 XP a set · 20 warm-up · 30 finisher · 100 for clearing the day · 25 for a new record</p>
      </Panel>

      <dl className="hud grid grid-cols-4 divide-x divide-line">
        {[
          ['Streak', String(streak(data))],
          ['Week', `${thisWeek}/5`],
          ['Sets', String(sets)],
          ['PRs', String(prCount)],
        ].map(([k, v]) => (
          <div key={k} className="min-w-0 px-2 py-2.5 text-center">
            <dt className="label">{k}</dt>
            <dd className="display mt-1 text-[26px] whitespace-nowrap tnum">{v}</dd>
          </div>
        ))}
      </dl>

      <Weight />

      <section>
        <h2 className="label mb-2">Lifts</h2>
        <ul className="space-y-2">
          {[...LIFTS, ...standIns(data)].filter((e) => history(data, e.anim).length > 0).map((e) => {
            const h = history(data, e.anim)
            const best = h.flatMap((x) => x.sets).reduce<(typeof h)[0]['sets'][0] | null>((b, s) => (!b || setScore(s) > setScore(b) ? s : b), null)
            const isOpen = open === e.anim
            return (
              <li key={e.anim} className="hud">
                <button type="button" className="flex min-h-14 w-full items-center gap-3 px-3 text-left" onClick={() => setOpen(isOpen ? null : e.anim)} aria-expanded={isOpen} disabled={!h.length}>
                  <span className="min-w-0 flex-1">
                    <span className={cx('block truncate text-[15px]', h.length ? 'text-ink' : 'text-faint')}>{e.name}</span>
                    <span className="block font-mono text-[12px] text-muted">{h.length ? `${h.length} session${h.length > 1 ? 's' : ''} · last ${shortDate(h[h.length - 1].date)}` : 'not logged yet'}</span>
                  </span>
                  {best && <span className="font-mono text-[14px] font-semibold text-volt">{setText(best, e)}</span>}
                  {h.length > 0 && <ChevronDown size={16} className={cx('text-faint transition', isOpen && 'rotate-180')} />}
                </button>
                {isOpen && (
                  <div className="border-t border-line px-3 pt-2 pb-3">
                    <Spark values={h.map((x) => Math.round(Math.max(...x.sets.map(setScore)) * 10) / 10)} label={`${e.name} best set per session`} from={h.length > 1 ? shortDate(h[0].date) : undefined} to={h.length > 1 ? shortDate(h[h.length - 1].date) : undefined} />
                    <p className="mt-1 text-[12px] text-faint">{e.unit === 'sec' ? 'Longest hold' : 'Strength score: estimated one-rep max (weight × (1 + reps ÷ 30))'} per session</p>
                    <ol className="mt-2 space-y-1">
                      {h
                        .slice(-6)
                        .reverse()
                        .map((x) => (
                          <li key={x.date} className="flex justify-between gap-3 font-mono text-[12px]">
                            <span className="text-muted">
                              {shortDate(x.date)}
                              {prs.get(x.date)?.has(e.anim) && <span className="ml-1.5 text-volt">PR</span>}
                            </span>
                            <span className="truncate text-ink">{x.sets.map((s) => setText(s, e)).join(', ')}</span>
                          </li>
                        ))}
                    </ol>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        {(() => {
          const unlogged = LIFTS.filter((e) => history(data, e.anim).length === 0)
          return unlogged.length ? (
            <p className="mt-2 text-[13px] text-faint">
              {unlogged.length === LIFTS.length
                ? 'Log a set and your lifts show up here: best set, history and records.'
                : `${unlogged.length} more lift${unlogged.length > 1 ? 's' : ''} show up here once you log them.`}
            </p>
          ) : null
        })()}
      </section>
    </div>
  )
}
