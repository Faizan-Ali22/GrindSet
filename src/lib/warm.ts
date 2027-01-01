// Gets the 3D demos of the day ready once the app has settled, so the first tap on an exercise shows its demo at once.
import type { Settings } from './types'

/** the phone's data saver is on: download only what is asked for */
export const saveData = () => !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData

/** `anims`: the one most likely to be opened first. Returns a function that calls it off */
export function warmDemos(anims: string[], stage: Settings['stage']): () => void {
  if (stage === 'off' || !anims.length || saveData() || !('DecompressionStream' in window)) return () => {}
  const go = () => void import('../three/FormStage').then((m) => m.warm(anims, stage === 'low' ? 'low' : 'auto')).catch(() => {})
  const idle = window.requestIdleCallback ?? ((f: () => void) => window.setTimeout(f, 200))
  let off = false
  const id = setTimeout(() => idle(() => !off && go()), 1200)
  return () => {
    off = true
    clearTimeout(id)
  }
}
