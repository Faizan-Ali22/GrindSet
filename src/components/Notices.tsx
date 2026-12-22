import { Download, RefreshCw, X } from 'lucide-react'
import { useState } from 'react'
import { useData } from '../lib/store'
import { backupDue, downloadBackup } from '../lib/backup'
import { useUpdate } from '../lib/update'
import { isoDay } from '../lib/dates'
import { useToast } from '../lib/toasts'

/** a new version is downloaded and ready: one tap switches to it */
export function UpdateBanner() {
  const { ready, apply } = useUpdate()
  if (!ready) return null
  return (
    <div className="hud mb-4 flex items-center gap-3 border-volt/50 p-3" role="status">
      <RefreshCw size={18} className="shrink-0 text-volt" />
      <p className="flex-1 text-[14px] text-ink">A new version of GrindSet is ready.</p>
      <button type="button" onClick={apply} className="h-11 rounded-control bg-volt px-4 font-mono text-[13px] font-semibold text-bg uppercase">
        Update
      </button>
    </div>
  )
}

/** reminds about a backup every two weeks once there are workouts worth keeping */
export function BackupNudge() {
  const store = useData()
  const toast = useToast()
  const [hidden, setHidden] = useState(false)
  if (hidden || !backupDue(store.data)) return null
  const last = store.data.settings.lastBackup
  return (
    <div className="hud mb-4 flex items-center gap-3 p-3" role="status">
      <p className="flex-1 text-[14px] text-ink">
        Your log lives only on this phone. Save a backup file{last ? '; the last one is over 2 weeks old' : ''}.
      </p>
      <button
        type="button"
        onClick={async () => {
          if (!(await downloadBackup(store.data))) return
          store.setSettings({ lastBackup: isoDay() })
          toast('Backup saved')
        }}
        className="btn flex h-11 items-center gap-1.5 rounded-control border border-line-2 px-3 font-mono text-[13px] font-semibold uppercase"
      >
        <Download size={15} /> Save
      </button>
      <button type="button" aria-label="Not now" onClick={() => setHidden(true)} className="grid h-11 w-9 place-items-center text-faint">
        <X size={17} />
      </button>
    </div>
  )
}
