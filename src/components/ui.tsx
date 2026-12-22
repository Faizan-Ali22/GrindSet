import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Minus, Plus } from 'lucide-react'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export function Panel({ children, className, ticks }: { children: ReactNode; className?: string; ticks?: boolean }) {
  return <section className={cx('hud', ticks && 'hud-ticks', className)}>{children}</section>
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'volt' | 'ghost' | 'line' | 'danger'; size?: 'md' | 'lg' }
export function Btn({ tone = 'line', size = 'md', className, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        'btn inline-flex items-center justify-center gap-2 rounded-control font-mono text-[13px] font-semibold uppercase tracking-[0.08em] transition active:scale-[0.97] disabled:opacity-40',
        size === 'lg' ? 'h-14 px-5' : 'h-11 px-4',
        tone === 'volt' && 'btn-volt bg-volt text-bg hover:brightness-105',
        tone === 'line' && 'border border-line-2 bg-panel-2 text-ink hover:border-faint',
        tone === 'ghost' && 'text-muted hover:text-ink',
        tone === 'danger' && 'border border-bad/50 text-bad hover:bg-bad/10',
        className,
      )}
    />
  )
}

export function IconBtn({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...rest}
      className={cx('btn grid h-11 w-11 shrink-0 place-items-center rounded-control border border-line bg-panel-2 text-ink transition hover:border-line-2 active:scale-95 disabled:opacity-40', className)}
    >
      {children}
    </button>
  )
}

/** what a typed number field holds while you type: a number when it reads as one in range, else nothing yet */
export function parseTyped(text: string, min: number, max: number): number | null {
  const t = text.trim().replace(',', '.')
  if (t === '' || !/^\d*\.?\d*$/.test(t) || t === '.') return null
  const n = Number(t)
  return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null
}

/**
 * A number field with − and + buttons; empty shows the suggestion faintly. While you type, the text is
 * yours: it's saved as soon as it reads as a number in range and only tidied when you leave the field,
 * so typing "83" never snaps to the minimum after the "8".
 */
export function Stepper({
  value,
  ghost,
  step,
  min = 0,
  max,
  unit,
  label,
  onChange,
  dim,
  start,
}: {
  value: number | null
  ghost?: number | null
  /** where + and − start from when the field and its suggestion are both empty */
  start?: number
  step: number
  min?: number
  max: number
  unit?: string
  label: string
  onChange: (v: number | null) => void
  dim?: boolean
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const base = value ?? ghost ?? null
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v * 100) / 100)))
  const bump = (dir: 1 | -1) => {
    setDraft(null)
    if (base == null) set(start ?? min)
    else set(base + dir * step)
  }
  return (
    <div className={cx('field flex h-12 items-stretch overflow-hidden rounded-control border border-line bg-bg/60 focus-within:border-volt/70', dim && 'opacity-60')}>
      <button type="button" aria-label={`Less ${label}`} className="grid w-10 shrink-0 place-items-center text-muted active:bg-panel-2" onClick={() => bump(-1)}>
        <Minus size={16} />
      </button>
      <label className="relative flex min-w-0 flex-1 items-center justify-center">
        <span className="sr-only">{label}</span>
        <input
          inputMode="decimal"
          type="text"
          autoComplete="off"
          enterKeyHint="done"
          className="w-full min-w-0 bg-transparent text-center font-mono text-[17px] font-semibold text-ink tnum outline-none placeholder:text-faint"
          value={draft ?? (value ?? '').toString()}
          placeholder={ghost != null ? String(ghost) : '–'}
          onChange={(e) => {
            const text = e.target.value
            setDraft(text)
            if (text.trim() === '') return onChange(null)
            const n = parseTyped(text, min, max)
            if (n !== null) onChange(n)
          }}
          onBlur={() => {
            if (draft !== null && draft.trim() !== '' && parseTyped(draft, min, max) === null) {
              // out of range or not a number: keep the closest valid value
              const n = Number(draft.replace(',', '.'))
              if (Number.isFinite(n)) set(n)
            }
            setDraft(null)
          }}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          onFocus={(e) => e.target.select()}
        />
        {unit && <span aria-hidden className="pointer-events-none absolute right-1 bottom-0.5 font-mono text-[10px] text-faint">{unit}</span>}
      </label>
      <button type="button" aria-label={`More ${label}`} className="grid w-10 shrink-0 place-items-center text-muted active:bg-panel-2" onClick={() => bump(1)}>
        <Plus size={16} />
      </button>
    </div>
  )
}

export function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  // a real checkbox underneath, so the label, keyboard and screen readers work without extra code
  return (
    <label className="flex min-h-14 w-full cursor-pointer items-center gap-3 py-2">
      <span className="flex-1">
        <span className="block text-[15px] text-ink">{label}</span>
        {hint && <span className="block text-[13px] text-muted">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden
        className={cx(
          'relative h-7 w-12 shrink-0 rounded-full border transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-volt',
          on ? 'border-volt bg-volt/90' : 'border-line-2 bg-panel-2',
        )}
      >
        <span className={cx('absolute top-0.5 h-5.5 w-5.5 rounded-full transition-all', on ? 'left-[22px] bg-bg' : 'left-0.5 bg-muted')} />
      </span>
    </label>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="seg flex rounded-control border border-line bg-bg/50 p-1">
      {options.map((o) => (
        <button
          key={o.v}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          onClick={() => onChange(o.v)}
          className={cx(
            'h-10 flex-1 rounded-chip font-mono text-[12px] font-semibold uppercase tracking-[0.06em] transition',
            value === o.v ? 'border border-volt bg-volt text-bg' : 'border border-transparent text-muted hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** a segmented bar: one block per step, filled up to `value` */
export function Blocks({ value, total, className }: { value: number; total: number; className?: string }) {
  return (
    <div className={cx('flex gap-[3px]', className)} aria-hidden>
      {Array.from({ length: Math.max(total, 1) }, (_, i) => (
        <span key={i} className={cx('h-1.5 flex-1 rounded-bar', i < value ? 'block-on bg-volt' : 'bg-line-2')} />
      ))}
    </div>
  )
}
