import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { Check, ChevronDown, ChevronLeft, ChevronRight, Minus, Pause, Play, Plus, Timer, TriangleAlert } from 'lucide-react'
import type { Exercise } from '../lib/types'
import { setsOf, useData } from '../lib/store'
import { useRest } from '../lib/timer'
import { useToast } from '../lib/toasts'
import { beep, buzz, unlockAudio } from '../lib/feedback'
import { ghostsFor, history, lastTime, setScore, startWeight, suggest, XP, doneSets } from '../lib/progress'
import { minSets } from '../lib/schedule'
import { setText, unitLabel } from '../lib/format'
import { Btn, IconBtn, Stepper, cx } from './ui'
import { ErrorBoundary } from './ErrorBoundary'
import type { CamName, FrameInfo } from '../three/FormStage'
import { musclesOf } from '../data/muscles'
import { active, slotDone } from '../lib/swaps'
import { MOVES } from '../data/moves'
import { SwapPanel } from './SwapPanel'

const FormStage = lazy(() => import('../three/FormStage'))

const CAMS: { v: CamName; label: string }[] = [
  { v: 'hero', label: '3/4' },
  { v: 'front', label: 'Front' },
  { v: 'side', label: 'Side' },
  { v: 'back', label: 'Back' },
  { v: 'top', label: 'Top' },
]
const PHASE: Record<FrameInfo['phase'], string> = { lift: 'DRIVE', squeeze: 'SQUEEZE', lower: 'CONTROL', pause: 'STRETCH' }
/** smaller jumps for light dumbbell lifts */
const SMALL_STEP = new Set(['lateral_raise', 'hammer_curl', 'hammer_curl_single', 'incline_curl', 'oh_triceps_ext'])

/** whether this device can draw 3D. Asked once: each test makes a WebGL context, which is slow and limited in number */
let webgl: boolean | undefined
function canWebGL(): boolean {
  if (webgl !== undefined) return webgl
  try {
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') || c.getContext('webgl')
    // the demo files are zipped: a browser from before 2023 that can't unzip them can't show the demos either
    webgl = !!gl && 'DecompressionStream' in window
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    webgl = false
  }
  return webgl
}

/** the muscles an exercise works, hardest first. With a 3D demo, a tap shows one of them alone */
function Works({ ex, picked, onPick }: { ex: Exercise; picked?: string | null; onPick?: (m: string | null) => void }) {
  return (
    <ul aria-label="Muscles worked" className="mt-2 flex flex-wrap gap-1.5">
      {musclesOf(ex.anim).map(([name, share]) => {
        const label = (
          <>
            <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full bg-(--worked)" style={{ opacity: 0.25 + 0.75 * share }} />
            {name}
          </>
        )
        const look = 'flex h-10 items-center gap-1.5 rounded-chip border px-2.5 text-[13px] font-semibold'
        return (
          <li key={name}>
            {onPick ? (
              <button type="button" aria-pressed={picked === name} onClick={() => onPick(picked === name ? null : name)} className={cx(look, picked === name ? 'border-(--worked) text-ink' : 'border-line text-muted')}>
                {label}
              </button>
            ) : (
              <span className={cx(look, 'border-line text-muted')}>{label}</span>
            )}
          </li>
        )
      })}
    </ul>
  )
}

function Stage({ ex }: { ex: Exercise }) {
  const { data } = useData()
  const [cam, setCam] = useState<CamName>('hero')
  const [muscle, setMuscle] = useState<string | null>(null)
  const [playing, setPlaying] = useState(true)
  const [slow, setSlow] = useState(false)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState<null | 'webgl' | 'files'>(() => (canWebGL() ? null : 'webgl'))
  const phaseRef = useRef<HTMLSpanElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const mode = data.settings.stage

  useEffect(() => {
    setCam('hero')
    setMuscle(null)
    setReady(false)
    setFailed((f) => (f === 'files' ? null : f))
  }, [ex.anim])

  const onFrame = (f: FrameInfo) => {
    if (phaseRef.current) phaseRef.current.textContent = f.kind === 'rep' ? `${PHASE[f.phase]} ${f.left.toFixed(1)}s` : f.kind === 'hold' ? 'HOLD · BREATHE' : 'STEADY PACE'
    if (barRef.current) barRef.current.style.transform = `scaleX(${f.kind === 'rep' ? f.progress : 1})`
  }

  if (mode === 'off' || failed)
    return (
      <div className="hud px-4 py-3">
        <p className="text-[14px] text-muted">
          {failed === 'files' ? "This demo isn't saved on your phone yet. Open it once with a connection. The form cues are below." : failed ? "This browser can't show the 3D demo. The form cues are below." : '3D demo is off. Turn it on in Settings.'}
        </p>
        <Works ex={ex} />
      </div>
    )

  return (
    <div className="relative">
      <div data-stage className="relative aspect-[16/11] max-h-[36vh] w-full overflow-hidden rounded-panel border border-line bg-[radial-gradient(120%_90%_at_50%_10%,var(--color-panel-2),var(--color-bg))]">
        <Suspense fallback={null}>
          <FormStage anim={ex.anim} cam={cam} muscle={muscle} playing={playing} speed={slow ? 0.5 : 1} quality={mode === 'low' ? 'low' : 'auto'} onFrame={onFrame} onReady={() => setReady(true)} onFail={setFailed} />
        </Suspense>
        {!ready && <div className="absolute inset-0 grid place-items-center font-mono text-[12px] tracking-[0.12em] text-faint">LOADING 3D…</div>}
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-chip border border-volt/40 bg-bg/80 px-2 py-1 font-mono text-[12px] font-semibold text-volt">
          <span className="h-1.5 w-1.5 rounded-full bg-volt" />
          <span ref={phaseRef}>—</span>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-line-2/70">
          <div ref={barRef} className="h-full origin-left bg-volt" style={{ transform: 'scaleX(0)' }} />
        </div>
      </div>
      <Works ex={ex} picked={muscle} onPick={setMuscle} />
      <div className="mt-2 flex items-center gap-2">
        <div className="no-scrollbar flex flex-1 gap-1 overflow-x-auto" role="radiogroup" aria-label="Camera">
          {CAMS.map((c) => (
            <button
              key={c.v}
              type="button"
              role="radio"
              aria-checked={cam === c.v}
              onClick={() => setCam(c.v)}
              className={cx('h-10 shrink-0 rounded-chip px-3 font-mono text-[12px] font-semibold uppercase', cam === c.v ? 'border border-volt bg-volt text-bg' : 'border border-line text-muted')}
            >
              {c.label}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setSlow((s) => !s)} className={cx('h-10 rounded-chip border px-2.5 font-mono text-[12px] font-semibold', slow ? 'border-volt text-volt' : 'border-line text-muted')} aria-pressed={slow}>
          {slow ? '½×' : '1×'}
        </button>
        <IconBtn label={playing ? 'Pause demo' : 'Play demo'} onClick={() => setPlaying((p) => !p)} className="h-10 w-10">
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </IconBtn>
      </div>
    </div>
  )
}

function SetRows({ ex, date }: { ex: Exercise; date: string }) {
  const store = useData()
  const { data } = store
  const rest = useRest()
  const toast = useToast()
  const session = data.sessions[date]
  const sets = setsOf(session, ex.id)
  const last = useMemo(() => lastTime(data, ex.anim, date), [data, ex.anim, date])
  const plan = useMemo(() => suggest(ex, last), [ex, last])
  const best = useMemo(() => Math.max(0, ...history(data, ex.anim).filter((h) => h.date < date).flatMap((h) => h.sets.map(setScore))), [data, ex.anim, date])
  const timed = ex.unit === 'sec'
  const weighted = !timed && ex.unit !== 'steps' && ex.unit !== 'min' && !ex.body
  const step = MOVES[ex.anim]?.step ?? (SMALL_STEP.has(ex.anim) ? 1 : 2.5)
  // sets done today with another version of this exercise still count toward it
  const elsewhere = slotDone(session, ex.slot ?? ex.id).length - doneSets(sets).length
  const doneCount = doneSets(sets).length + elsewhere
  const s = data.settings
  const ghosts = ghostsFor(sets, plan.sets)

  const [popped, setPopped] = useState<number | null>(null)
  const tick = (i: number) => {
    unlockAudio()
    const ghost = ghosts[i]
    const nowDone = store.toggleSet(date, ex.id, i, ghost)
    if (!nowDone) return
    setPopped(i)
    if (s.haptics) buzz(25)
    if (s.sound) beep('tick')
    const logged = { w: sets[i].w ?? ghost?.w ?? null, r: sets[i].r ?? ghost?.r ?? null, done: true }
    const record = best > 0 && setScore(logged) > best + 1e-9
    toast(record ? `New record · +${XP.set + XP.record} XP` : `+${XP.set} XP`, 'xp')
    if (i < sets.length - 1 || doneCount + 1 < sets.length + elsewhere) rest.start(ex.restSec, ex.name)
  }

  return (
    <div>
      <div className="mb-2 flex items-start gap-2 rounded-control border border-line bg-bg/50 p-3">
        <span className="mt-0.5 font-mono text-[11px] font-semibold tracking-[0.12em] text-volt">AIM</span>
        <div className="min-w-0 flex-1 text-[14px] leading-snug">
          <p className="text-ink">{plan.tip}</p>
          {last && (
            <p className="mt-1 text-[13px] text-muted">
              Last time: {last.sets.map((x) => setText(x, ex)).join(', ')}
            </p>
          )}
        </div>
      </div>
      <div className={cx('grid items-center gap-2 px-1 pb-1.5 font-mono text-[11px] tracking-[0.12em] text-muted', weighted ? 'grid-cols-[28px_1fr_1fr_48px]' : 'grid-cols-[28px_1fr_48px]')}>
        <span>SET</span>
        {weighted && <span>KG</span>}
        <span>{unitLabel(ex).toUpperCase()}</span>
        <span className="text-center">DONE</span>
      </div>
      <ul className="space-y-2">
        {sets.map((set, i) => {
          const ghost = ghosts[i]
          return (
            <li key={i} className={cx('-mx-1.5 grid items-center gap-2 rounded-panel px-1.5 py-1 transition-colors', set.done && 'bg-volt/[0.06]', weighted ? 'grid-cols-[28px_1fr_1fr_48px]' : 'grid-cols-[28px_1fr_48px]')}>
              <span className={cx('text-center font-mono text-[15px] font-semibold', set.done ? 'text-volt' : 'text-muted')}>{i + 1}</span>
              {weighted && <Stepper label="weight in kg" value={set.w} ghost={ghost?.w} start={startWeight(ex.anim)} step={step} max={500} onChange={(v) => store.updateSet(date, ex.id, i, { w: v })} dim={set.done} />}
              <Stepper
                label={unitLabel(ex)}
                value={set.r}
                ghost={ghost?.r}
                start={timed || ex.unit === 'min' ? 30 : ex.unit === 'steps' ? 8000 : 10}
                step={timed ? 5 : ex.unit === 'steps' ? 500 : 1}
                max={ex.unit === 'steps' ? 100000 : timed || ex.unit === 'min' ? 600 : 100}
                onChange={(v) => store.updateSet(date, ex.id, i, { r: v })}
                dim={set.done}
              />
              <m.button
                type="button"
                onClick={() => tick(i)}
                aria-pressed={set.done}
                aria-label={`Set ${i + 1} ${set.done ? 'done' : 'not done'}`}
                animate={set.done ? { scale: [1, 1.18, 1] } : { scale: 1 }}
                transition={{ duration: 0.28 }}
                whileTap={{ scale: 0.9 }}
                className={cx('relative grid h-12 w-12 place-items-center rounded-control border-2', set.done ? 'border-volt bg-volt text-bg' : 'border-line-2 text-faint')}
              >
                <Check size={22} strokeWidth={3} />
                {set.done && popped === i && <span className="tick-ring" aria-hidden onAnimationEnd={() => setPopped(null)} />}
              </m.button>
            </li>
          )
        })}
      </ul>
      <div className="mt-2 flex items-center gap-2">
        <Btn onClick={() => store.addSet(date, ex.id)} className="flex-1" disabled={sets.length >= 12}>
          <Plus size={15} /> Set
        </Btn>
        <Btn onClick={() => store.removeSet(date, ex.id)} className="flex-1" disabled={sets.length <= 1 || sets[sets.length - 1].done}>
          <Minus size={15} /> Set
        </Btn>
        <Btn onClick={() => rest.start(ex.restSec, ex.name)} className="flex-1" aria-label={`Start ${ex.rest} rest`}>
          <Timer size={15} /> Rest
        </Btn>
      </div>
      <p className="mt-2 text-[12px] text-faint">
        {doneCount}/{sets.length + elsewhere} sets · plan {ex.scheme} · needs {minSets(ex)} to count
        {elsewhere > 0 && ` · ${elsewhere} done with another version`}
      </p>
    </div>
  )
}

/** warm-up and finisher: a timer and a done button instead of sets */
function Bookend({ ex, date, which }: { ex: Exercise; date: string; which: 'warmup' | 'finisher' }) {
  const store = useData()
  const rest = useRest()
  const toast = useToast()
  const done = !!store.data.sessions[date]?.[which]
  const minutes = Number(ex.scheme.match(/\d+/)?.[0] ?? 5)
  return (
    <div className="grid grid-cols-2 gap-2">
      <Btn size="lg" onClick={() => (unlockAudio(), rest.start(minutes * 60, ex.name))}>
        <Timer size={17} /> {minutes}:00 timer
      </Btn>
      <Btn
        size="lg"
        tone={done ? 'line' : 'volt'}
        onClick={() => {
          store.toggleBookend(date, which)
          if (!done) toast(`+${which === 'warmup' ? XP.warmup : XP.finisher} XP`, 'xp')
        }}
        aria-pressed={done}
      >
        <Check size={17} /> {done ? 'Done' : 'Mark done'}
      </Btn>
    </div>
  )
}

export function ExerciseSheet({ list, index, date, onIndex, onClose }: { list: Exercise[]; index: number; date: string; onIndex: (i: number) => void; onClose: () => void }) {
  const slot = list[index]
  const { data } = useData()
  const session = data.sessions[date]
  const ex = active(slot, session, data.settings)
  const side = data.settings.weakerSide
  const bookend = slot.id === 'daily_warmup' ? 'warmup' : slot.id === 'daily_finisher' ? 'finisher' : null
  const scroller = useRef<HTMLDivElement>(null)
  // braces matter: newer browsers return a promise from scrollTo, and an effect may only return a cleanup function
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [index, ex.id])

  return (
    <m.div
      className="fixed inset-0 z-40 flex flex-col bg-bg"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 320, damping: 34 }}
      role="dialog"
      aria-modal="true"
      aria-label={ex.name}
    >
      <header className="flex items-center gap-2 border-b border-line px-3 pt-[calc(env(safe-area-inset-top)+8px)] pb-2">
        <IconBtn label="Close" onClick={onClose}>
          <ChevronDown size={20} />
        </IconBtn>
        <div className="min-w-0 flex-1 text-center">
          <p className="font-mono text-[11px] tracking-[0.14em] text-muted">
            {index + 1} / {list.length}
          </p>
          <h2 className="display text-[22px] leading-tight [text-wrap:balance]">{ex.name}</h2>
        </div>
        <IconBtn label="Previous exercise" disabled={index === 0} onClick={() => onIndex(index - 1)}>
          <ChevronLeft size={20} />
        </IconBtn>
        <IconBtn label="Next exercise" disabled={index === list.length - 1} onClick={() => onIndex(index + 1)}>
          <ChevronRight size={20} />
        </IconBtn>
      </header>
      <div ref={scroller} className="flex-1 overflow-y-auto overscroll-contain px-3 pt-3 pb-32">
        <ErrorBoundary key={ex.id} onReset={onClose}>
          <div className="mx-auto max-w-xl space-y-3">
            <Stage ex={ex} />
            <SwapPanel slot={slot} ex={ex} date={date} />
            <dl className="hud flex divide-x divide-line">
              {[
                ['Plan', ex.scheme],
                ['Rest', ex.rest],
                ['Tempo', '3 s down'],
              ].map(([k, v]) => (
                <div key={k} className="min-w-0 flex-1 px-3 py-2">
                  <dt className="label">{k}</dt>
                  <dd className="mt-0.5 font-mono text-[14px] font-semibold whitespace-nowrap text-ink">{v}</dd>
                </div>
              ))}
            </dl>
            {(ex.badge || ex.unilateral) && (
              <div className="flex flex-wrap gap-2">
                {ex.badge && <span className="rounded-chip border border-ember/50 px-2 py-1 font-mono text-[12px] font-semibold text-ember uppercase">{ex.badge}</span>}
                {ex.unilateral && (
                  <span className="rounded-chip border border-volt/50 px-2 py-1 font-mono text-[12px] font-semibold text-volt">
                    {side ? `START WITH YOUR ${side.toUpperCase()} SIDE` : 'WEAKER SIDE FIRST · SET IT IN SETTINGS'}
                  </span>
                )}
              </div>
            )}
            {ex.note && (
              <p className="flex gap-2 rounded-control border border-ember/40 bg-ember/5 p-3 text-[14px] text-ink">
                <TriangleAlert size={16} className="mt-0.5 shrink-0 text-ember" />
                {ex.note}
              </p>
            )}
            <section className="hud p-3">{bookend ? <Bookend ex={ex} date={date} which={bookend} /> : <SetRows ex={ex} date={date} />}</section>
            <section className="hud p-3">
              <h3 className="label mb-2">Form</h3>
              <ol className="space-y-2">
                {ex.cues.map((c, i) => (
                  <li key={i} className="flex gap-2.5 text-[14px] leading-snug text-ink">
                    <span className="font-mono text-[13px] font-semibold text-volt">{String(i + 1).padStart(2, '0')}</span>
                    {c}
                  </li>
                ))}
              </ol>
            </section>
            <AnimatePresence>
              {index < list.length - 1 && (
                <Btn size="lg" tone="volt" className="w-full" onClick={() => onIndex(index + 1)}>
                  Next: {active(list[index + 1], session, data.settings).name} <ChevronRight size={18} />
                </Btn>
              )}
            </AnimatePresence>
          </div>
        </ErrorBoundary>
      </div>
    </m.div>
  )
}
