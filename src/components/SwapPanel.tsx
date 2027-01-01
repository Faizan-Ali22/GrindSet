import { useEffect, useId, useState } from 'react'
import { Check, ChevronDown, Dumbbell, Flame, Repeat2, Undo2 } from 'lucide-react'
import type { Exercise } from '../lib/types'
import { useData } from '../lib/store'
import { altsFor, fatLossOf, gearOf, swapped } from '../lib/swaps'
import { FAT_LOSS_RULE, FIT, type Alt, type Fit } from '../data/alternatives'
import { saveData } from '../lib/warm'
import { fetchDemo } from '../three/coach'
import { Btn, Toggle, cx } from './ui'

const FIT_CLS: Record<Fit, string> = {
  upgrade: 'border-volt bg-volt text-bg',
  full: 'border-volt/60 text-volt',
  close: 'border-line-2 text-ink',
  partial: 'border-ember/60 text-ember',
}

function FitChip({ fit }: { fit: Fit }) {
  return <span className={cx('shrink-0 rounded-chip border px-1.5 py-0.5 font-mono text-[12px] font-semibold', FIT_CLS[fit])}>{FIT[fit].label}</span>
}

/** what a swap does for each of the two goals */
function Impact({ alt }: { alt: Alt }) {
  return (
    <dl className="mt-2 space-y-2 text-[14px] leading-snug">
      <div>
        <dt className="flex items-center gap-1.5 text-[13px] font-semibold text-volt">
          <Dumbbell size={14} aria-hidden /> Muscle
        </dt>
        <dd className="mt-0.5 text-ink">{alt.muscle}</dd>
      </div>
      <div>
        <dt className="flex items-center gap-1.5 text-[13px] font-semibold text-ember">
          <Flame size={14} aria-hidden /> Fat loss
        </dt>
        <dd className="mt-0.5 text-muted">{fatLossOf(alt)}</dd>
      </div>
    </dl>
  )
}

/** "Can't do this one?": the stand-ins for a plan exercise, what each does for you, and the one in use */
export function SwapPanel({ slot, ex, date }: { slot: Exercise; ex: Exercise; date: string }) {
  const store = useData()
  const [open, setOpen] = useState(false)
  const listId = useId()
  const alts = altsFor(slot)
  // while you read the list, get the demos in it ready
  const demos = open && store.data.settings.stage !== 'off' && !saveData() ? alts.map((a) => a.key).join(' ') : ''
  useEffect(() => {
    if (demos) demos.split(' ').forEach((a) => void fetchDemo(a))
  }, [demos])
  if (!alts.length) return null
  const now = ex.id === slot.id ? null : ex.anim
  const current = alts.find((a) => a.key === now)
  const weekly = alts.find((a) => a.key === store.data.settings.swaps[slot.anim])
  const always = !!now && store.data.settings.swaps[slot.anim] === now
  const slotName = slot.name.replace(/^(Warm-Up|Finisher): /, '')

  const pick = (key: string | null) => {
    store.swap(date, slot, key)
    setOpen(false)
  }

  return (
    <section className="hud p-3" aria-label="Alternatives">
      {!current && weekly && (
        <div className="mb-3 border-b border-line pb-3">
          <p className="text-[14px] text-muted">
            <span className="font-semibold text-ink">{swapped(slot, weekly.key).name}</span> is back next time: you use it every week.
          </p>
          <Btn className="mt-2 w-full" onClick={() => store.swap(date, slot, null, false)}>
            Stop using it every week
          </Btn>
        </div>
      )}
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={listId} className="flex min-h-11 w-full items-center gap-3 text-left">
        <Repeat2 size={18} className="shrink-0 text-volt" />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-ink">{current ? `Instead of ${slotName}` : 'Can’t do this one?'}</span>
          <span className="block text-[13px] text-muted">
            {current ? `${always ? 'Every week' : 'Today only'}. See what it does, change it or go back` : `${alts.length} alternatives, with what each does for you`}
          </span>
        </span>
        <ChevronDown size={18} className={cx('shrink-0 text-faint transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div id={listId}>
          {current && (
            <div className="mt-2 border-t border-line pt-3">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[16px] leading-tight font-semibold text-ink">{ex.name}</h3>
                <FitChip fit={current.fit} />
              </div>
              <Impact alt={current} />
              <Toggle on={always} onChange={(v) => store.swap(date, slot, current.key, v)} label="Use this every week" hint={always ? `Always replaces ${slotName}` : 'Off: this swap is for today only'} />
              <Btn className="mb-1 w-full" onClick={() => pick(null)}>
                <Undo2 size={15} /> Back to {slotName}
              </Btn>
            </div>
          )}
          <ul className="mt-2 divide-y divide-line border-t border-line">
            {alts
              .filter((a) => a.key !== now)
              .map((a) => {
                const e = swapped(slot, a.key)
                return (
                  <li key={a.key} className="py-3">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-[16px] leading-tight font-semibold text-ink">{e.name}</h3>
                      <FitChip fit={a.fit} />
                    </div>
                    <p className="mt-1 text-[13px] text-muted">{gearOf(a.key)}</p>
                    {e.scheme !== slot.scheme && <p className="mt-0.5 font-mono text-[12px] text-ink">{e.scheme}</p>}
                    <Impact alt={a} />
                    <Btn className="mt-3 w-full" onClick={() => pick(a.key)} aria-label={`Use ${e.name} today`}>
                      <Check size={15} /> Use today
                    </Btn>
                  </li>
                )
              })}
          </ul>
          <div className="border-t border-line pt-3 text-[13px] leading-snug text-muted">
            <p>{FAT_LOSS_RULE}</p>
            <p className="mt-1.5">
              {[...new Set(alts.map((a) => a.fit))].map((f) => `${FIT[f].label}: ${FIT[f].hint}`).join('. ')}.
            </p>
          </div>
        </div>
      )}
    </section>
  )
}
