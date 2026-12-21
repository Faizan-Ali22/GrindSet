import { useEffect } from 'react'

/** keeps the screen on while `on` is true, where the browser supports it; it comes back after the tab is shown again */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let alive = true
    const get = async () => {
      try {
        if (document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen')
        if (!alive) void lock?.release()
      } catch {
        /* refused, for example on low battery */
      }
    }
    const onVis = () => void (document.visibilityState === 'visible' && get())
    void get()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      alive = false
      document.removeEventListener('visibilitychange', onVis)
      void lock?.release()
    }
  }, [on])
}
