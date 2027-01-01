// Lets the app offer a new version as soon as it has downloaded, instead of waiting for every GrindSet
// window to close (an app on the home screen is rarely fully closed).
import { useEffect, useState } from 'react'

let waiting: ServiceWorker | null = null
const listeners = new Set<() => void>()
const announce = (w: ServiceWorker) => {
  waiting = w
  listeners.forEach((f) => f())
}

/** asks the service worker to download the 3D demos for offline use (about 6 MB, once), after the app has settled.
 *  Not with the phone's data saver on: then each demo is saved when it's first opened. */
function saveDemos() {
  if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return
  setTimeout(() => void navigator.serviceWorker.ready.then((reg) => reg.active?.postMessage('save-demos')), 4000)
}

/** registers the service worker and watches for a new version; production builds only */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
      if (reg.waiting && navigator.serviceWorker.controller) announce(reg.waiting)
      reg.addEventListener('updatefound', () => {
        const w = reg.installing
        w?.addEventListener('statechange', () => {
          if (w.state === 'installed' && navigator.serviceWorker.controller) announce(w)
        })
      })
      // look for a new version whenever the app comes back to the front
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void reg.update().catch(() => {}))
      saveDemos()
      let reloaded = false
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloaded) return
        reloaded = true
        location.reload()
      })
    } catch {
      /* no offline support in this browser */
    }
  })
}

/** true once a new version is ready; call apply() to switch to it (the page reloads) */
export function useUpdate(): { ready: boolean; apply: () => void } {
  const [ready, setReady] = useState(() => waiting !== null)
  useEffect(() => {
    const f = () => setReady(true)
    listeners.add(f)
    return () => {
      listeners.delete(f)
    }
  }, [])
  return { ready, apply: () => waiting?.postMessage('skip-waiting') }
}
