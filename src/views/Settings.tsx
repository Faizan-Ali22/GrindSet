import { useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { useData } from '../lib/store'
import { exportJson, importJson } from '../lib/io'
import { isoDay } from '../lib/dates'
import { useToast } from '../lib/toasts'
import { Btn, Panel, Segmented, Toggle } from '../components/ui'

export function Settings() {
  const store = useData()
  const s = store.data.settings
  const toast = useToast()
  const file = useRef<HTMLInputElement>(null)
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')

  const download = () => {
    const blob = new Blob([exportJson(store.data)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `grindset-data-${isoDay()}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="label">Settings</p>
        <h1 className="display mt-1 text-[44px]">Setup</h1>
      </div>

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
        <Toggle label="Keep screen on" hint="While the workout is open" on={s.keepAwake} onChange={(v) => store.setSettings({ keepAwake: v })} />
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
        <p className="mb-3 text-[14px] text-muted">Everything stays on this phone. Save a backup file now and then, and load it on a new phone or after clearing the browser.</p>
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

      <p className="pb-4 text-center font-mono text-[12px] text-faint">GrindSet · works offline · your data never leaves this device</p>
    </div>
  )
}
