import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { useData } from '../lib/store'
import { importJson } from '../lib/io'
import { downloadBackup } from '../lib/backup'
import { isoDay, shortDate } from '../lib/dates'
import { useToast } from '../lib/toasts'
import { Btn, Panel, Segmented, Toggle, cx } from '../components/ui'
import { DAYS } from '../data/plan'
import { WEEKDAY_NAMES, weekdaysOf } from '../lib/schedule'
import { STYLES, THEMES } from '../lib/themes'
import { Check } from 'lucide-react'

/** Monday first, the way most calendars here show a week */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

export function Settings() {
  const store = useData()
  const s = store.data.settings
  const toast = useToast()
  const file = useRef<HTMLInputElement>(null)
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')

  const download = async () => {
    if (await downloadBackup(store.data)) store.setSettings({ lastBackup: isoDay() })
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="label">Settings</p>
        <h1 className="display mt-1 text-[44px]">Setup</h1>
      </div>

      <Panel className="p-4">
        <h2 className="label mb-1">Push day</h2>
        <p className="mb-3 text-[14px] text-muted">Pick the weekday your week starts with Push. Pull, Legs, Upper and Lower follow on the next days, then two rest days. Workouts you've logged stay as they are.</p>
        <Segmented
          label="Push day"
          value={String(s.startDay)}
          options={WEEK_ORDER.map((d) => ({ v: String(d), label: WEEKDAY_NAMES[d].slice(0, 3) }))}
          onChange={(v) => store.setSettings({ startDay: Number(v) })}
        />
        <p className="mt-3 font-mono text-[12px] leading-relaxed text-muted" aria-live="polite">
          {DAYS.map((d) => `${d.label} ${weekdaysOf(d.id, s.startDay).map((w) => WEEKDAY_NAMES[w].slice(0, 3)).join(' & ')}`).join(' · ')}
        </p>
      </Panel>

      <Panel className="p-4">
        <h2 className="label mb-1">Theme</h2>
        <p className="mb-3 text-[14px] text-muted">Changes the colours right away, the 3D coach included. Saved on this phone.</p>
        <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 gap-2">
          {THEMES.map((t) => {
            const on = s.theme === t.id
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={on}
                data-theme={t.id}
                onClick={() => store.setSettings({ theme: t.id })}
                className={cx('pick relative flex min-h-24 w-full flex-col gap-2 rounded-control border bg-bg p-3 text-left transition', on ? 'border-volt' : 'border-line')}
              >
                <span className="flex h-6 w-full items-center gap-1 rounded-chip border border-line bg-panel px-1.5" aria-hidden>
                  <span className="h-2.5 flex-1 rounded-bar bg-volt" />
                  <span className="h-2.5 w-2 rounded-bar bg-ember" />
                </span>
                <span className="min-w-0">
                  <span className="display block text-[19px] leading-tight text-ink">{t.name}</span>
                  <span className="block text-[12px] leading-snug text-muted">{t.blurb}</span>
                </span>
                {on && <Check size={16} className="absolute top-2 right-2 text-volt" aria-hidden />}
              </button>
            )
          })}
        </div>
      </Panel>

      <Panel className="p-4">
        <h2 className="label mb-1">Style</h2>
        <p className="mb-3 text-[14px] text-muted">The shape of things: corners, outlines, shadows and glass. Works with any theme.</p>
        <div role="radiogroup" aria-label="Style" className="grid grid-cols-2 gap-2">
          {STYLES.map((st) => {
            const on = s.style === st.id
            return (
              <button
                key={st.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => store.setSettings({ style: st.id })}
                className={cx('pick relative flex min-h-24 w-full flex-col gap-2 rounded-control border p-3 text-left transition', on ? 'border-volt bg-volt-wash' : 'border-line')}
              >
                <span data-style={st.id} className="flex h-11 w-16 shrink-0 items-center justify-center" aria-hidden>
                  <span className="hud flex h-8 w-14 items-center justify-center">
                    <span className="btn btn-volt h-3.5 w-8 rounded-control border-0 bg-volt" />
                  </span>
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold text-ink">{st.name}</span>
                  <span className="block text-[12px] leading-snug text-muted">{st.blurb}</span>
                </span>
                {on && <Check size={16} className="absolute top-2 right-2 text-volt" aria-hidden />}
              </button>
            )
          })}
        </div>
      </Panel>

      <Panel className="p-4">
        <h2 className="label mb-1">Weaker side</h2>
        <p className="mb-3 text-[14px] text-muted">One-arm and one-leg lifts start with this side, and the stronger side stops at the same reps.</p>
        <Segmented
          label="Weaker side"
          value={s.weakerSide ?? 'unset'}
          options={[
            { v: 'left', label: 'Left' },
            { v: 'right', label: 'Right' },
            { v: 'unset', label: 'Not sure' },
          ]}
          onChange={(v) => store.setSettings({ weakerSide: v === 'unset' ? null : v })}
        />
      </Panel>

      <Panel className="divide-y divide-line px-4">
        <Toggle label="Sounds" hint="A beep when rest is over" on={s.sound} onChange={(v) => store.setSettings({ sound: v })} />
        <Toggle label="Vibration" hint="Buzz when rest is over and a set is ticked" on={s.haptics} onChange={(v) => store.setSettings({ haptics: v })} />
        <Toggle label="Keep screen on" hint="While an exercise or the rest timer is open" on={s.keepAwake} onChange={(v) => store.setSettings({ keepAwake: v })} />
      </Panel>

      <Panel className="p-4">
        <h2 className="label mb-1">3D form demo</h2>
        <p className="mb-3 text-[14px] text-muted">Battery saver draws at a lower resolution and 30 frames a second.</p>
        <Segmented
          label="3D form demo"
          value={s.stage}
          options={[
            { v: 'auto', label: 'Full' },
            { v: 'low', label: 'Saver' },
            { v: 'off', label: 'Off' },
          ]}
          onChange={(v) => store.setSettings({ stage: v })}
        />
      </Panel>

      <Panel className="p-4">
        <h2 className="label mb-1">Your data</h2>
        <p className="mb-3 text-[14px] text-muted">Everything stays on this phone. Save a backup file now and then, and load it on a new phone or after clearing the browser. Last backup: {s.lastBackup ? shortDate(s.lastBackup) : 'never'}.</p>
        <div className="grid grid-cols-2 gap-2">
          <Btn onClick={download}>
            <Download size={15} /> Backup
          </Btn>
          <Btn onClick={() => file.current?.click()}>
            <Upload size={15} /> Restore
          </Btn>
        </div>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            try {
              const next = importJson(await f.text())
              store.replaceAll(next)
              setError('')
              toast(`Restored ${Object.keys(next.sessions).length} workouts`)
            } catch (err) {
              setError((err as Error).message)
            }
          }}
        />
        {error && <p className="mt-2 text-[14px] text-bad" role="alert">{error}</p>}
        <div className="mt-4 border-t border-line pt-4">
          {confirm ? (
            <div className="grid grid-cols-2 gap-2">
              <Btn tone="danger" onClick={() => (store.resetAll(), setConfirm(false), toast('All data deleted'))}>
                Delete all
              </Btn>
              <Btn onClick={() => setConfirm(false)}>Keep it</Btn>
            </div>
          ) : (
            <Btn tone="danger" className="w-full" onClick={() => setConfirm(true)}>
              Delete all workout data
            </Btn>
          )}
          {!store.saved && <p className="mt-2 text-[14px] text-bad" role="alert">The last change couldn't be saved on this device. Free some space or leave private browsing, then try again.</p>}
        </div>
      </Panel>

      <div className="pb-4 text-center">
        <p className="font-mono text-[12px] text-faint">GrindSet · works offline · your data never leaves this device</p>
        <a href={`${import.meta.env.BASE_URL}licenses.txt`} target="_blank" rel="noreferrer" className="inline-grid h-11 place-items-center px-4 text-[13px] text-muted underline">
          Open source licences
        </a>
      </div>
    </div>
  )
}
