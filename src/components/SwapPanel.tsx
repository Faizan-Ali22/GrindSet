import { useId, useState } from 'react'
import { Check, ChevronDown, Dumbbell, Flame, Repeat2, Undo2 } from 'lucide-react'
import type { Exercise } from '../lib/types'
import { useData } from '../lib/store'
import { altsFor, fatLossOf, gearOf, swapped } from '../lib/swaps'
import { FAT_LOSS_RULE, FIT, type Alt, type Fit } from '../data/alternatives'
import { useToast } from '../lib/toasts'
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
    <dl className="mt-2 space-y-1.5 text-[14px] leading-snug">
      <div className="flex gap-2">
        <dt className="mt-0.5 shrink-0 text-volt">
          <Dumbbell size={15} aria-hidden />
          <span className="sr-only">Muscle</span>
        </dt>
        <dd className="text-ink">{alt.muscle}</dd>
      </div>
      <div className="flex gap-2">
        <dt className="mt-0.5 shrink-0 text-ember">
          <Flame size={15} aria-hidden />
          <span className="sr-only">Fat loss</span>
        </dt>
        <dd className="text-muted">{fatLossOf(alt)}</dd>
      </div>
    </dl>
  )
}

/** "Can't do this one?": the stand-ins for a plan exercise, what each does for you, and the one in use */
export function SwapPanel({ slot, ex, date }: { slot: Exercise; ex: Exercise; date: string }) {
  const store = useData()
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const listId = useId()
  const alts = altsFor(slot)
  if (!alts.length) return null
  const now = ex.id === slot.id ? null : ex.anim
  const current = alts.find((a) => a.key === now)
  const weekly = alts.find((a) => a.key === store.data.settings.swaps[slot.anim])
  const always = !!now && store.data.settings.swaps[slot.anim] === now
  const slotName = slot.name.replace(/^(Warm-Up|Finisher): /, '')

  const pick = (key: string | null) => {
    store.swap(date, slot, key)
    setOpen(false)
    toast(key ? `Swapped to ${swapped(slot, key).name}` : `Back to ${slotName}`)
  }

  return (
    <section className="hud p-3" aria-label="Alternatives">
      {current && (
        <div className="mb-3">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[14px] text-muted">
              Instead of <span className="font-semibold text-ink">{slotName}</span>
            </p>
            <FitChip fit={current.fit} />
          </div>
          <Impact alt={current} />
          <div className="mt-1 border-t border-line">
            <Toggle on={always} onChange={(v) => store.swap(date, slot, current.key, v)} label="Use this every week" hint={always ? `Always replaces ${slotName}` : 'Off: this swap is for today only'} />
          </div>
          <Btn className="w-full" onClick={() => pick(null)}>
            <Undo2 size={15} /> Back to {slotName}
          </Btn>
        </div>
      )}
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
          <span className="block text-[15px] font-semibold text-ink">{current ? 'Other options' : 'Can’t do this one?'}</span>
          <span className="block text-[13px] text-muted">
            {current ? `${alts.length - 1} more` : `${alts.length} alternatives`}, with what each does for you
          </span>
        </span>
        <ChevronDown size={18} className={cx('shrink-0 text-faint transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div id={listId}>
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
