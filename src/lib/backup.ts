import type { AppData } from './types'
import { exportJson } from './io'
import { daysBetween, isoDay } from './dates'
import { trained } from './progress'

/** what the Android app (.github/workflows/apk.yml) adds to the page; absent in a browser */
type NativeBridge = { nativePromise?: (plugin: string, method: string, options: object) => Promise<{ uri?: string }> }

/**
 * Saves the backup file through the browser's download, or through the share sheet in the Android app,
 * which can't save downloads. Resolves to false if the file wasn't handed over.
 */
export async function downloadBackup(data: AppData, today = isoDay()): Promise<boolean> {
  const name = `grindset-data-${today}.json`
  const native = (globalThis as { Capacitor?: NativeBridge }).Capacitor
  if (native?.nativePromise) {
    try {
      const file = await native.nativePromise('Filesystem', 'writeFile', { path: name, data: exportJson(data), directory: 'CACHE', encoding: 'utf8' })
      await native.nativePromise('Share', 'share', { title: name, files: [file.uri] })
      return true
    } catch {
      return false // closed the share sheet, or it couldn't open
    }
  }
  const blob = new Blob([exportJson(data)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  return true
}

/**
 * Time to remind about a backup: there are at least 3 workouts worth keeping, and either there has never
 * been a backup or the last one is 14 days old or more.
 */
export function backupDue(data: AppData, today = isoDay()): boolean {
  if (Object.values(data.sessions).filter(trained).length < 3) return false
  const last = data.settings.lastBackup
  return !last || daysBetween(last, today) >= 14
}
