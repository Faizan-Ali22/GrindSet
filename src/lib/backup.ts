import type { AppData } from './types'
import { exportJson } from './io'
import { daysBetween, isoDay } from './dates'
import { trained } from './progress'

/** saves the backup file through the browser's download */
export function downloadBackup(data: AppData, today = isoDay()) {
  const blob = new Blob([exportJson(data)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `grindset-data-${today}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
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
