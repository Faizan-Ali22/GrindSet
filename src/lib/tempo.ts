// The rep rhythm the 3D demos follow, from the plan's tempo rule: lift in about 1 second,
// squeeze, then lower over 3 seconds, and a short pause at the stretch.

export const TEMPO = { lift: 1.0, squeeze: 0.6, lower: 3.0, pause: 0.6 } as const
export const REP_SECONDS = TEMPO.lift + TEMPO.squeeze + TEMPO.lower + TEMPO.pause

export type Phase = 'lift' | 'squeeze' | 'lower' | 'pause'

/** minimum-jerk curve: the speed profile a person's limb follows in a smooth, deliberate movement */
const ease = (t: number) => t * t * t * (10 + t * (6 * t - 15))

/**
 * Where a rep is at `t` seconds. `pos` runs 0 at the stretched end to 1 at the contracted end,
 * `phase` names the part of the rep, and `left` is the seconds left in that part.
 */
export function repAt(t: number): { pos: number; phase: Phase; left: number; progress: number } {
  const x = ((t % REP_SECONDS) + REP_SECONDS) % REP_SECONDS
  const progress = x / REP_SECONDS
  if (x < TEMPO.lift) return { pos: ease(x / TEMPO.lift), phase: 'lift', left: TEMPO.lift - x, progress }
  let y = x - TEMPO.lift
  if (y < TEMPO.squeeze) return { pos: 1, phase: 'squeeze', left: TEMPO.squeeze - y, progress }
  y -= TEMPO.squeeze
  if (y < TEMPO.lower) return { pos: 1 - ease(y / TEMPO.lower), phase: 'lower', left: TEMPO.lower - y, progress }
  y -= TEMPO.lower
  return { pos: 0, phase: 'pause', left: TEMPO.pause - y, progress }
}
