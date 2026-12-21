// Sound and vibration for the rest timer and finished sets. Both are optional (Settings).

let ctx: AudioContext | null = null

/** call from a tap, so the browser lets the timer beep later */
export function unlockAudio() {
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    /* no audio on this device */
  }
}

/** short tones: 'done' for a finished rest, 'tick' for a logged set, 'level' for a level up */
export function beep(kind: 'done' | 'tick' | 'level' = 'done') {
  if (!ctx) return
  const notes = kind === 'tick' ? [880] : kind === 'level' ? [523, 659, 784, 1047] : [660, 880, 660]
  const now = ctx.currentTime
  notes.forEach((f, i) => {
    const o = ctx!.createOscillator()
    const g = ctx!.createGain()
    o.type = 'triangle'
    o.frequency.value = f
    const t = now + i * (kind === 'tick' ? 0 : 0.14)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.01)
    g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'tick' ? 0.08 : 0.16))
    o.connect(g).connect(ctx!.destination)
    o.start(t)
    o.stop(t + 0.2)
  })
}

export function buzz(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* not supported */
  }
}
